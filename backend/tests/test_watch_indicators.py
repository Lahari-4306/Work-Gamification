"""Tests for Watch game feature calculator indicators.

Tests cover:
- false_alarm_rate
- missed_event_rate
- scan_coverage
- post_change_accuracy
"""

import pytest
from uuid import uuid4
from datetime import datetime, timezone

from app.models.session_models import Session, RawGameEvent, SessionStatus
from app.services.feature_calculator import calculate_watch_features


class TestWatchFeatureCalculator:
    """Test calculation of Watch game indicators."""

    def test_false_alarm_rate_calculation(self):
        """Test false_alarm_rate calculation with standing-order-aware logic."""
        session_id = uuid4()
        session = Session(
            id=session_id,
            assignment_id=uuid4(),
            participant_id=uuid4(),
            scenario_id=uuid4(),
            status=SessionStatus.completed,
        )

        events = [
            RawGameEvent(
                id=uuid4(),
                session_id=session_id,
                event_id="e1",
                event_type="session_start",
                event_schema_version="1.0.0",
                utc_timestamp=datetime.now(timezone.utc).isoformat(),
                elapsed_ms=0,
                state_json={},
                info_available_json={},
                payload_json={"duration_seconds": 720, "phase_definitions": [{"phase_number": 1, "start_time_s": 0, "standing_orders": ["SO-001"]}]},
            ),
            RawGameEvent(
                id=uuid4(),
                session_id=session_id,
                event_id="e2",
                event_type="contact_spawned",
                event_schema_version="1.0.0",
                utc_timestamp=datetime.now(timezone.utc).isoformat(),
                elapsed_ms=1000,
                state_json={},
                info_available_json={},
                payload_json={
                    "contact_id": "CT-1",
                    "spawn_time_ms": 1000,
                    "true_classification": "civilian",
                    "zone": "alpha",
                    "speed": 10,
                },
            ),
            RawGameEvent(
                id=uuid4(),
                session_id=session_id,
                event_id="e3",
                event_type="response_alarm",
                event_schema_version="1.0.0",
                utc_timestamp=datetime.now(timezone.utc).isoformat(),
                elapsed_ms=2000,
                state_json={},
                info_available_json={},
                payload_json={"contact_id": "CT-1"},
            ),
        ]

        features = calculate_watch_features(events, session)
        # CT-1 is civilian, SO-001 says ALLOW civilian. Participant responded ALARM.
        # This is a false alarm.
        assert features["false_alarm_rate"] == 1.0
        assert features["false_alarm_rate_sample_count"] == 1

    def test_missed_event_rate_calculation(self):
        """Test missed_event_rate calculation for military contacts in zone Alpha."""
        session_id = uuid4()
        session = Session(
            id=session_id,
            assignment_id=uuid4(),
            participant_id=uuid4(),
            scenario_id=uuid4(),
            status=SessionStatus.completed,
        )

        events = [
            RawGameEvent(
                id=uuid4(),
                session_id=session_id,
                event_id="e1",
                event_type="session_start",
                event_schema_version="1.0.0",
                utc_timestamp=datetime.now(timezone.utc).isoformat(),
                elapsed_ms=0,
                state_json={},
                info_available_json={},
                payload_json={"duration_seconds": 720, "phase_definitions": [{"phase_number": 1, "start_time_s": 0, "standing_orders": ["SO-003"]}]},
            ),
            RawGameEvent(
                id=uuid4(),
                session_id=session_id,
                event_id="e2",
                event_type="contact_spawned",
                event_schema_version="1.0.0",
                utc_timestamp=datetime.now(timezone.utc).isoformat(),
                elapsed_ms=1000,
                state_json={},
                info_available_json={},
                payload_json={
                    "contact_id": "CT-mil",
                    "spawn_time_ms": 1000,
                    "true_classification": "military",
                    "zone": "alpha",
                    "speed": 20,
                },
            ),
            # No response given (missed event)
        ]

        features = calculate_watch_features(events, session)
        # SO-003 requires ALARM for military in zone Alpha. No response -> missed event.
        assert features["missed_event_rate"] == 1.0
        assert features["missed_event_rate_sample_count"] == 1

    def test_scan_coverage_calculation(self):
        """Test scan_coverage calculation."""
        session_id = uuid4()
        session = Session(
            id=session_id,
            assignment_id=uuid4(),
            participant_id=uuid4(),
            scenario_id=uuid4(),
            status=SessionStatus.completed,
        )

        events = [
            RawGameEvent(
                id=uuid4(),
                session_id=session_id,
                event_id="e1",
                event_type="session_start",
                event_schema_version="1.0.0",
                utc_timestamp=datetime.now(timezone.utc).isoformat(),
                elapsed_ms=0,
                state_json={},
                info_available_json={},
                payload_json={"duration_seconds": 10, "phase_definitions": []},  # 10 seconds = 10,000 ms
            ),
            RawGameEvent(
                id=uuid4(),
                session_id=session_id,
                event_id="e2",
                event_type="scan_performed",
                event_schema_version="1.0.0",
                utc_timestamp=datetime.now(timezone.utc).isoformat(),
                elapsed_ms=1000,
                state_json={},
                info_available_json={},
                payload_json={"scan_area": {"sector": "north"}},
            ),
        ]

        features = calculate_watch_features(events, session)
        # 1 scan of 5000ms window out of 10,000ms duration = 0.5 (or min(5000, 10000)/10000 = 0.5)
        assert features["scan_coverage"] == 0.5
        assert features["scan_coverage_sample_count"] == 1

    def test_post_change_accuracy_calculation(self):
        """Test post_change_accuracy calculation for contacts spawned after phase change."""
        session_id = uuid4()
        session = Session(
            id=session_id,
            assignment_id=uuid4(),
            participant_id=uuid4(),
            scenario_id=uuid4(),
            status=SessionStatus.completed,
        )

        events = [
            RawGameEvent(
                id=uuid4(),
                session_id=session_id,
                event_id="e1",
                event_type="session_start",
                event_schema_version="1.0.0",
                utc_timestamp=datetime.now(timezone.utc).isoformat(),
                elapsed_ms=0,
                state_json={},
                info_available_json={},
                payload_json={
                    "duration_seconds": 720,
                    "phase_definitions": [
                        {"phase_number": 1, "start_time_s": 0, "standing_orders": ["SO-001"]},
                        {"phase_number": 2, "start_time_s": 5, "standing_orders": ["SO-002"]},
                    ],
                },
            ),
            RawGameEvent(
                id=uuid4(),
                session_id=session_id,
                event_id="e2",
                event_type="standing_orders_changed",
                event_schema_version="1.0.0",
                utc_timestamp=datetime.now(timezone.utc).isoformat(),
                elapsed_ms=5000,
                state_json={},
                info_available_json={},
                payload_json={"phase_number": 2},
            ),
            RawGameEvent(
                id=uuid4(),
                session_id=session_id,
                event_id="e3",
                event_type="contact_spawned",
                event_schema_version="1.0.0",
                utc_timestamp=datetime.now(timezone.utc).isoformat(),
                elapsed_ms=6000,  # Spawned after phase change (5000ms)
                state_json={},
                info_available_json={},
                payload_json={
                    "contact_id": "CT-post",
                    "spawn_time_ms": 6000,
                    "true_classification": "unknown",
                    "zone": "bravo",
                    "speed": 15,
                },
            ),
            RawGameEvent(
                id=uuid4(),
                session_id=session_id,
                event_id="e4",
                event_type="response_challenge",
                event_schema_version="1.0.0",
                utc_timestamp=datetime.now(timezone.utc).isoformat(),
                elapsed_ms=7000,
                state_json={},
                info_available_json={},
                payload_json={"contact_id": "CT-post"},
            ),
        ]

        features = calculate_watch_features(events, session)
        # Phase 2 standing orders: SO-002 ("CHALLENGE all unknown contacts").
        # Contact is unknown, response is challenge -> correct!
        assert features["post_change_accuracy"] == 1.0
        assert features["post_change_accuracy_sample_count"] == 1
