import { useState, useEffect } from "react";
import { getConsent, acceptConsent, ConsentOut } from "../../services/api";

export function Settings() {
  const [consent, setConsent] = useState<ConsentOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [consentVersion, setConsentVersion] = useState("1.0");

  useEffect(() => {
    getConsent()
      .then(setConsent)
      .catch(() => {
        // Consent may not exist yet; that's OK
      })
      .finally(() => setLoading(false));
  }, []);

  const handleAccept = async () => {
    setSaving(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const updated = await acceptConsent({ version: consentVersion });
      setConsent(updated);
      setSuccessMessage("Consent recorded successfully");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record consent");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600">Application preferences.</p>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">{error}</div>}
      {successMessage && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md text-sm">{successMessage}</div>}

      <div className="bg-white p-6 rounded-lg shadow border space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Data Processing Consent</h2>
        {loading ? (
          <p className="text-gray-600 text-sm">Loading...</p>
        ) : consent ? (
          <div>
            <p className="text-sm text-gray-700">
              Consent accepted on {new Date(consent.accepted_at).toLocaleDateString()} (version {consent.version})
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-gray-700">
              By using this application, you consent to the processing of your data for the purpose of the work gamification program.
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Consent Version</label>
              <input
                type="text"
                value={consentVersion}
                onChange={(e) => setConsentVersion(e.target.value)}
                className="block w-32 border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <button
              onClick={handleAccept}
              disabled={saving}
              className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? "Accepting..." : "Accept Consent"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Settings;