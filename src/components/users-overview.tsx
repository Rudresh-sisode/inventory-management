"use client";

import { useEffect, useState } from "react";

type PostgresUser = {
  id: number;
  email: string;
  password: string;
};

type MongoUser = {
  _id?: string;
  email?: string;
  password?: string;
};

type UsersApiResponse = {
  postgres: PostgresUser[];
  mongodb: MongoUser[];
};

export function UsersOverview() {
  const [data, setData] = useState<UsersApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadUsers = async () => {
      try {
        setIsLoading(true);
        const response = await fetch("/api/users", {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }

        const result = (await response.json()) as UsersApiResponse;
        setData(result);
        setError(null);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load users");
      } finally {
        setIsLoading(false);
      }
    };

    void loadUsers();

    return () => controller.abort();
  }, []);

  return (
    <section className="space-y-3 rounded-xl border p-4">
      <h2 className="text-lg font-semibold">Users From Databases</h2>

      {isLoading ? (
        <p className="text-muted-foreground text-sm">Loading users...</p>
      ) : error ? (
        <p className="text-sm text-red-600">Error: {error}</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <h3 className="mb-2 font-medium">PostgreSQL</h3>
            <ul className="space-y-2 text-sm">
              {data?.postgres.map((user) => (
                <li key={user.id} className="rounded border p-2">
                  <p>
                    <span className="font-medium">Email:</span> {user.email}
                  </p>
                  <p>
                    <span className="font-medium">Password:</span>{" "}
                    {user.password}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-2 font-medium">MongoDB</h3>
            <ul className="space-y-2 text-sm">
              {data?.mongodb.map((user, index) => (
                <li key={user._id ?? String(index)} className="rounded border p-2">
                  <p>
                    <span className="font-medium">Email:</span> {user.email}
                  </p>
                  <p>
                    <span className="font-medium">Password:</span>{" "}
                    {user.password}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
