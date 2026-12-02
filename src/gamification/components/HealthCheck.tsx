import React from "react";
import { getJson } from "../../services/api";

export function HealthCheck() {
  const [data, setData] = React.useState<{ status: string; service: string } | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    getJson<{ status: string; service: string }>("/health")
      .then(setData)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Unknown error"));
  }, []);

  if (error) return <div className="p-4 text-red-600 text-sm">Backend unreachable: {error}</div>;
  if (!data) return <div className="p-4 text-gray-600 text-sm">Checking backend...</div>;
  return (
    <div className="p-4 border rounded bg-green-50 border-green-200 text-green-800 text-sm">
      <strong>{data.service}</strong> is {data.status}.
    </div>
  );
}