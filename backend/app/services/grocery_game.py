"""Grocery Planning game logic.

Implements scenario parameters, product generation, price changes,
requirement changes, and trip transitions.
"""

import random
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from app.models.models import Scenario, ScenarioGame
from app.models.session_models import Session, SessionStatus
from app.schemas.game_schemas import GroceryScenarioDefinition, GroceryScenarioScoringRules


# ============================================================================
# Product Generation
# ============================================================================

GROCERY_CATEGORIES = ["dairy", "produce", "pantry", "household", "meat", "frozen", "bakery", "beverages"]

PRODUCT_TEMPLATES = {
    "dairy": [
        {"id": "milk_1L", "name": "Whole Milk 1L", "unit": "1L", "base_price": 3.50, "nutrition": {"calories": 60, "protein": 3.3, "fat": 3.3, "carbs": 4.8, "sodium": 44}, "shelf_life_days": 7},
        {"id": "milk_2L", "name": "Whole Milk 2L", "unit": "2L", "base_price": 5.80, "nutrition": {"calories": 60, "protein": 3.3, "fat": 3.3, "carbs": 4.8, "sodium": 44}, "shelf_life_days": 7},
        {"id": "cheese_200g", "name": "Cheddar Cheese 200g", "unit": "200g", "base_price": 4.20, "nutrition": {"calories": 400, "protein": 25, "fat": 33, "carbs": 1.3, "sodium": 620}, "shelf_life_days": 30},
        {"id": "yogurt_500g", "name": "Greek Yogurt 500g", "unit": "500g", "base_price": 3.80, "nutrition": {"calories": 59, "protein": 10, "fat": 0.4, "carbs": 3.6, "sodium": 36}, "shelf_life_days": 14},
        {"id": "butter_250g", "name": "Unsalted Butter 250g", "unit": "250g", "base_price": 4.50, "nutrition": {"calories": 717, "protein": 0.9, "fat": 81, "carbs": 0.1, "sodium": 11}, "shelf_life_days": 60},
    ],
    "produce": [
        {"id": "organic_apples_1kg", "name": "Organic Apples 1kg", "unit": "1kg", "base_price": 5.50, "nutrition": {"calories": 52, "protein": 0.3, "fat": 0.2, "carbs": 14, "sodium": 1}, "shelf_life_days": 14},
        {"id": "bananas_1kg", "name": "Bananas 1kg", "unit": "1kg", "base_price": 2.80, "nutrition": {"calories": 89, "protein": 1.1, "fat": 0.3, "carbs": 23, "sodium": 1}, "shelf_life_days": 7},
        {"id": "carrots_1kg", "name": "Carrots 1kg", "unit": "1kg", "base_price": 2.20, "nutrition": {"calories": 41, "protein": 0.9, "fat": 0.2, "carbs": 10, "sodium": 69}, "shelf_life_days": 21},
        {"id": "broccoli_500g", "name": "Broccoli 500g", "unit": "500g", "base_price": 3.00, "nutrition": {"calories": 34, "protein": 2.8, "fat": 0.4, "carbs": 7, "sodium": 33}, "shelf_life_days": 5},
        {"id": "spinach_200g", "name": "Baby Spinach 200g", "unit": "200g", "base_price": 3.50, "nutrition": {"calories": 23, "protein": 2.9, "fat": 0.4, "carbs": 3.6, "sodium": 79}, "shelf_life_days": 5},
    ],
    "pantry": [
        {"id": "bread_loaf", "name": "Whole Wheat Bread", "unit": "1 loaf", "base_price": 3.20, "nutrition": {"calories": 247, "protein": 13, "fat": 3.4, "carbs": 41, "sodium": 400}, "shelf_life_days": 5},
        {"id": "rice_1kg", "name": "Basmati Rice 1kg", "unit": "1kg", "base_price": 4.50, "nutrition": {"calories": 365, "protein": 7, "fat": 0.7, "carbs": 80, "sodium": 1}, "shelf_life_days": 365},
        {"id": "pasta_500g", "name": "Spaghetti 500g", "unit": "500g", "base_price": 2.00, "nutrition": {"calories": 371, "protein": 13, "fat": 1.5, "carbs": 75, "sodium": 6}, "shelf_life_days": 730},
        {"id": "oats_1kg", "name": "Rolled Oats 1kg", "unit": "1kg", "base_price": 3.80, "nutrition": {"calories": 389, "protein": 17, "fat": 7, "carbs": 66, "sodium": 2}, "shelf_life_days": 365},
        {"id": "beans_canned", "name": "Canned Black Beans", "unit": "400g", "base_price": 1.80, "nutrition": {"calories": 132, "protein": 8.9, "fat": 0.5, "carbs": 24, "sodium": 240}, "shelf_life_days": 1095},
    ],
    "household": [
        {"id": "toilet_paper_12", "name": "Toilet Paper 12 rolls", "unit": "12 pack", "base_price": 8.00, "nutrition": {}, "shelf_life_days": 730},
        {"id": "dish_soap", "name": "Dish Soap 500ml", "unit": "500ml", "base_price": 3.50, "nutrition": {}, "shelf_life_days": 730},
        {"id": "laundry_detergent", "name": "Laundry Detergent 1L", "unit": "1L", "base_price": 7.00, "nutrition": {}, "shelf_life_days": 730},
        {"id": "paper_towels", "name": "Paper Towels 6 rolls", "unit": "6 pack", "base_price": 6.50, "nutrition": {}, "shelf_life_days": 730},
        {"id": "trash_bags", "name": "Trash Bags 30ct", "unit": "30 pack", "base_price": 5.00, "nutrition": {}, "shelf_life_days": 730},
    ],
    "meat": [
        {"id": "chicken_breast_500g", "name": "Chicken Breast 500g", "unit": "500g", "base_price": 6.50, "nutrition": {"calories": 165, "protein": 31, "fat": 3.6, "carbs": 0, "sodium": 74}, "shelf_life_days": 2},
        {"id": "ground_beef_500g", "name": "Ground Beef 500g", "unit": "500g", "base_price": 7.00, "nutrition": {"calories": 250, "protein": 26, "fat": 17, "carbs": 0, "sodium": 72}, "shelf_life_days": 2},
        {"id": "salmon_300g", "name": "Atlantic Salmon 300g", "unit": "300g", "base_price": 12.00, "nutrition": {"calories": 208, "protein": 20, "fat": 13, "carbs": 0, "sodium": 59}, "shelf_life_days": 2},
        {"id": "eggs_12", "name": "Large Eggs 12ct", "unit": "12 pack", "base_price": 4.50, "nutrition": {"calories": 155, "protein": 13, "fat": 11, "carbs": 1.1, "sodium": 124}, "shelf_life_days": 21},
        {"id": "bacon_300g", "name": "Bacon 300g", "unit": "300g", "base_price": 5.50, "nutrition": {"calories": 541, "protein": 37, "fat": 42, "carbs": 1.4, "sodium": 1717}, "shelf_life_days": 7},
    ],
    "frozen": [
        {"id": "frozen_peas_500g", "name": "Frozen Peas 500g", "unit": "500g", "base_price": 2.50, "nutrition": {"calories": 81, "protein": 5.4, "fat": 0.4, "carbs": 14, "sodium": 5}, "shelf_life_days": 365},
        {"id": "frozen_berries_300g", "name": "Mixed Berries 300g", "unit": "300g", "base_price": 4.50, "nutrition": {"calories": 57, "protein": 0.7, "fat": 0.3, "carbs": 14, "sodium": 1}, "shelf_life_days": 365},
        {"id": "frozen_pizza", "name": "Frozen Pizza", "unit": "1", "base_price": 6.00, "nutrition": {"calories": 266, "protein": 11, "fat": 10, "carbs": 33, "sodium": 560}, "shelf_life_days": 180},
        {"id": "ice_cream_1L", "name": "Vanilla Ice Cream 1L", "unit": "1L", "base_price": 5.00, "nutrition": {"calories": 207, "protein": 3.5, "fat": 11, "carbs": 24, "sodium": 80}, "shelf_life_days": 180},
        {"id": "frozen_fish_400g", "name": "Frozen Fish Fillets 400g", "unit": "400g", "base_price": 8.00, "nutrition": {"calories": 110, "protein": 24, "fat": 1.3, "carbs": 0, "sodium": 85}, "shelf_life_days": 180},
    ],
    "bakery": [
        {"id": "bagels_6", "name": "Plain Bagels 6ct", "unit": "6 pack", "base_price": 4.00, "nutrition": {"calories": 250, "protein": 10, "fat": 1.5, "carbs": 48, "sodium": 440}, "shelf_life_days": 5},
        {"id": "croissants_4", "name": "Butter Croissants 4ct", "unit": "4 pack", "base_price": 5.50, "nutrition": {"calories": 406, "protein": 8, "fat": 21, "carbs": 46, "sodium": 380}, "shelf_life_days": 3},
        {"id": "muffins_4", "name": "Blueberry Muffins 4ct", "unit": "4 pack", "base_price": 4.80, "nutrition": {"calories": 377, "protein": 5, "fat": 16, "carbs": 54, "sodium": 390}, "shelf_life_days": 4},
        {"id": "tortillas_10", "name": "Flour Tortillas 10ct", "unit": "10 pack", "base_price": 3.00, "nutrition": {"calories": 218, "protein": 6, "fat": 5, "carbs": 36, "sodium": 350}, "shelf_life_days": 14},
        {"id": "pita_6", "name": "Pita Bread 6ct", "unit": "6 pack", "base_price": 3.20, "nutrition": {"calories": 275, "protein": 9, "fat": 1.2, "carbs": 56, "sodium": 420}, "shelf_life_days": 7},
    ],
    "beverages": [
        {"id": "orange_juice_1L", "name": "Orange Juice 1L", "unit": "1L", "base_price": 4.00, "nutrition": {"calories": 45, "protein": 0.7, "fat": 0.2, "carbs": 10, "sodium": 1}, "shelf_life_days": 14},
        {"id": "coffee_250g", "name": "Ground Coffee 250g", "unit": "250g", "base_price": 7.00, "nutrition": {"calories": 0, "protein": 0.1, "fat": 0, "carbs": 0, "sodium": 2}, "shelf_life_days": 365},
        {"id": "tea_20bags", "name": "Black Tea 20 bags", "unit": "20 pack", "base_price": 3.50, "nutrition": {"calories": 1, "protein": 0, "fat": 0, "carbs": 0.3, "sodium": 0}, "shelf_life_days": 730},
        {"id": "sparkling_water_1L", "name": "Sparkling Water 1L", "unit": "1L", "base_price": 1.50, "nutrition": {"calories": 0, "protein": 0, "fat": 0, "carbs": 0, "sodium": 5}, "shelf_life_days": 365},
        {"id": "sports_drink_500ml", "name": "Electrolyte Drink 500ml", "unit": "500ml", "base_price": 2.50, "nutrition": {"calories": 20, "protein": 0, "fat": 0, "carbs": 5, "sodium": 150}, "shelf_life_days": 180},
    ],
}


def generate_products_for_trip(
    trip_number: int,
    products_per_trip: int,
    price_volatility: float,
    previous_products: list[dict] | None = None,
) -> list[dict[str, Any]]:
    """Generate products visible on shelf for a given trip.

    Some products carry over from previous trip (with price changes).
    New products are added to maintain variety.
    """
    all_products = []
    for cat_products in PRODUCT_TEMPLATES.values():
        all_products.extend(cat_products)

    # If previous products exist, carry some over
    carried_products = []
    if previous_products:
        carry_count = min(len(previous_products), max(2, products_per_trip // 3))
        carried = random.sample(previous_products, carry_count)
        for p in carried:
            # Apply price volatility
            price_change = random.uniform(-price_volatility, price_volatility)
            new_price = round(p["base_price"] * (1 + price_change), 2)
            new_price = max(0.50, new_price)  # floor
            carried_products.append({
                **p,
                "base_price": new_price,
                "actual_price": new_price,  # revealed on inspection
                "carried_over": True,
                "previous_price": p["base_price"],
            })

    # Fill remaining slots with new random products
    remaining = products_per_trip - len(carried_products)
    available = [p for p in all_products if p["id"] not in [cp["id"] for cp in carried_products]]
    new_products = random.sample(available, min(remaining, len(available)))

    for p in new_products:
        p = {**p, "actual_price": p["base_price"], "carried_over": False}
        carried_products.append(p)

    random.shuffle(carried_products)
    return carried_products[:products_per_trip]


def generate_requirements(
    trip_number: int,
    requirement_change_rate: int,
    essential_ratio: float,
    previous_requirements: list[dict] | None = None,
) -> list[dict[str, Any]]:
    """Generate household requirements for a trip."""
    # Base requirements for trip 1
    base_requirements = [
        {"id": "breakfast_dairy", "description": "Breakfast dairy for 4 people x 3 days", "category": "dairy", "quantity_needed": 3, "priority": "essential", "trip_introduced": 1},
        {"id": "breakfast_fruit", "description": "Breakfast fruit for 4 people x 3 days", "category": "produce", "quantity_needed": 12, "priority": "essential", "trip_introduced": 1},
        {"id": "lunch_protein", "description": "Lunch protein for 4 people x 3 days", "category": "meat", "quantity_needed": 3, "priority": "preferred", "trip_introduced": 1},
        {"id": "dinner_vegetables", "description": "Dinner vegetables for 4 people x 3 days", "category": "produce", "quantity_needed": 6, "priority": "essential", "trip_introduced": 1},
        {"id": "pantry_staples", "description": "Pantry staples (rice, pasta, beans)", "category": "pantry", "quantity_needed": 5, "priority": "preferred", "trip_introduced": 1},
        {"id": "household_essentials", "description": "Household essentials (paper, soap)", "category": "household", "quantity_needed": 3, "priority": "optional", "trip_introduced": 1},
    ]

    requirements = list(base_requirements)

    # Add new requirements for later trips
    if trip_number >= 2:
        new_reqs = [
            {"id": "snack_kids", "description": "After-school snacks for kids", "category": "pantry", "quantity_needed": 4, "priority": "preferred", "trip_introduced": 2},
            {"id": "weekend_brunch", "description": "Weekend brunch ingredients", "category": "bakery", "quantity_needed": 3, "priority": "optional", "trip_introduced": 2},
            {"id": "guest_meals", "description": "Meals for weekend guests", "category": "meat", "quantity_needed": 2, "priority": "optional", "trip_introduced": 2},
        ]
        # Add requirement_change_rate new requirements
        for i in range(min(requirement_change_rate, len(new_reqs))):
            req = new_reqs[i].copy()
            req["id"] = f"{req['id']}_t{trip_number}"
            req["trip_introduced"] = trip_number
            requirements.append(req)

    # Adjust essential ratio
    essential_count = sum(1 for r in requirements if r["priority"] == "essential")
    total = len(requirements)
    target_essential = int(total * essential_ratio)

    if essential_count > target_essential:
        # Demote some essential to preferred
        essential_items = [r for r in requirements if r["priority"] == "essential"]
        to_demote = random.sample(essential_items, essential_count - target_essential)
        for r in to_demote:
            r["priority"] = "preferred"
    elif essential_count < target_essential:
        # Promote some preferred to essential
        preferred_items = [r for r in requirements if r["priority"] == "preferred"]
        to_promote = random.sample(preferred_items, min(target_essential - essential_count, len(preferred_items)))
        for r in to_promote:
            r["priority"] = "essential"

    return requirements


# ============================================================================
# Scenario Validation
# ============================================================================

def validate_scenario_definition(definition: GroceryScenarioDefinition) -> list[str]:
    """Validate scenario definition, return list of warnings (empty if valid)."""
    warnings = []

    if definition.initial_budget < 20:
        warnings.append("initial_budget very low; may be impossible to meet requirements")

    if definition.trip_count > 3 and definition.initial_budget < 150:
        warnings.append("High trip count with low budget may be frustrating")

    if definition.price_volatility > 0.5:
        warnings.append("High price volatility makes planning very difficult")

    if definition.requirement_change_rate > 3:
        warnings.append("Many new requirements per trip may overwhelm participant")

    if not definition.products:
        warnings.append("No products defined; will use default templates")

    if not definition.requirements:
        warnings.append("No requirements defined; will use default templates")

    return warnings


def validate_scenario_scoring_rules(rules: GroceryScenarioScoringRules) -> list[str]:
    """Validate scoring rules, return list of warnings."""
    warnings = []

    total_weight = (
        rules.essential_first_weight +
        rules.budget_utilization_weight +
        rules.comparison_bonus +
        rules.adaptation_penalty +
        abs(rules.decision_time_weight)
    )

    if total_weight == 0:
        warnings.append("All scoring weights are zero; no scoring will occur")

    return warnings


# ============================================================================
# Session State Helpers
# ============================================================================

def create_initial_session_state(
    scenario_def: GroceryScenarioDefinition,
) -> dict[str, Any]:
    """Create initial game state for a new session."""
    trip_products = generate_products_for_trip(
        1,
        scenario_def.products_per_trip,
        scenario_def.price_volatility,
    )
    requirements = generate_requirements(
        1,
        scenario_def.requirement_change_rate,
        scenario_def.essential_ratio,
    )

    return {
        "current_trip": 1,
        "total_trips": scenario_def.trip_count,
        "budget": scenario_def.initial_budget,
        "initial_budget": scenario_def.initial_budget,
        "products": trip_products,
        "requirements": requirements,
        "cart": [],
        "inspected_products": {},
        "trip_history": [],
        "price_change_notifications": [],
        "requirement_change_notifications": [],
    }


def create_trip_transition_state(
    current_state: dict[str, Any],
    scenario_def: GroceryScenarioDefinition,
    trip_completed: bool,
) -> dict[str, Any]:
    """Create state for next trip based on current state and trip outcome."""
    next_trip = current_state["current_trip"] + 1

    if next_trip > scenario_def.trip_count:
        return current_state  # No more trips

    # Generate new products for next trip
    previous_products = current_state.get("products", [])
    new_products = generate_products_for_trip(
        next_trip,
        scenario_def.products_per_trip,
        scenario_def.price_volatility,
        previous_products,
    )

    # Generate new requirements
    previous_requirements = current_state.get("requirements", [])
    new_requirements = generate_requirements(
        next_trip,
        scenario_def.requirement_change_rate,
        scenario_def.essential_ratio,
        previous_requirements,
    )

    # Carry over budget
    budget = current_state.get("budget", scenario_def.initial_budget)

    # Record price changes from carried products
    price_changes = []
    for np in new_products:
        if np.get("carried_over") and "previous_price" in np:
            price_changes.append({
                "product_id": np["id"],
                "old_price": np["previous_price"],
                "new_price": np["base_price"],
            })

    # Record new requirements
    new_req_ids = {r["id"] for r in new_requirements}
    prev_req_ids = {r["id"] for r in previous_requirements}
    added_reqs = [r for r in new_requirements if r["id"] not in prev_req_ids]

    return {
        **current_state,
        "current_trip": next_trip,
        "products": new_products,
        "requirements": new_requirements,
        "cart": [],
        "inspected_products": {},
        "budget": budget,
        "price_change_notifications": price_changes,
        "requirement_change_notifications": added_reqs,
    }


def validate_purchase(
    state: dict[str, Any],
    product_id: str,
    quantity: int,
) -> tuple[bool, str | None]:
    """Validate if a purchase is allowed. Returns (allowed, error_message)."""
    product = next((p for p in state["products"] if p["id"] == product_id), None)
    if not product:
        return False, "Product not found on shelf"

    total_price = product["actual_price"] * quantity
    if total_price > state["budget"]:
        return False, "Insufficient budget"

    return True, None


def calculate_grocery_score(
    session_state: dict[str, Any],
    features: dict[str, Any],
    scoring_rules: GroceryScenarioScoringRules,
) -> dict[str, Any]:
    """Calculate final score based on features and scoring rules."""
    score = 0.0
    breakdown = {}

    # Essential first ratio
    if features.get("essential_first_ratio") is not None:
        essential_score = features["essential_first_ratio"] * scoring_rules.essential_first_weight * 100
        score += essential_score
        breakdown["essential_first"] = essential_score

    # Budget utilization
    if features.get("budget_utilization") is not None:
        # Reward spending close to budget without exceeding
        util = features["budget_utilization"]
        if util <= 1.0:
            budget_score = (1.0 - abs(util - 0.9)) * scoring_rules.budget_utilization_weight * 100
        else:
            budget_score = -abs(util - 1.0) * scoring_rules.budget_utilization_weight * 100
        score += budget_score
        breakdown["budget_utilization"] = budget_score

    # Comparison bonus
    comparison_score = features.get("comparison_count", 0) * scoring_rules.comparison_bonus * 10
    score += comparison_score
    breakdown["comparisons"] = comparison_score

    # Adaptation penalty (fewer revisions = better adaptation to changes)
    if features.get("plan_revision_count", 0) > 0:
        revision_penalty = features["plan_revision_count"] * scoring_rules.adaptation_penalty * 10
        score -= revision_penalty
        breakdown["adaptation_penalty"] = -revision_penalty

    # Decision time (configurable direction)
    if features.get("avg_decision_time_ms") is not None:
        time_score = features["avg_decision_time_ms"] / 1000 * scoring_rules.decision_time_weight
        score += time_score
        breakdown["decision_time"] = time_score

    return {
        "total_score": round(score, 2),
        "breakdown": breakdown,
        "max_possible": 500,  # approximate
    }