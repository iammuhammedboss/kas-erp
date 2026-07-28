'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';

interface Customer {
  id: string;
  code?: string;
  name: string;
  type: string;
  mobile?: string | null;
}

export default function StatementsPage() {
  const [q, setQ] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['statements-customers'],
    queryFn: () => api<{ items: Customer[] }>('/customers?pageSize=500'),
  });
  const all = data?.items ?? [];
  const items = q
    ? all.filter((c) => `${c.name} ${c.code ?? ''} ${c.mobile ?? ''}`.toLowerCase().includes(q.toLowerCase()))
    : all;

  return (
    <div className="space-y-3">
      <PageHeader title="Statements" subtitle="Customer account ledgers" />
      <div className="card">
        <input
          className="input mb-3"
          placeholder="Search customer by name, code or mobile…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {isLoading ? (
          <p className="text-gray-500">Loading…</p>
        ) : items.length === 0 ? (
          <p className="text-gray-500">No customers found.</p>
        ) : (
          <ul className="divide-y">
            {items.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/customers/${c.id}/statement`}
                  className="flex items-center justify-between gap-3 py-2 active:bg-gray-50"
                >
                  <span>
                    <span className="font-medium text-gray-900">{c.name}</span>
                    <span className="ms-2 text-xs text-gray-500">{c.code}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="chip text-xs">{c.type}</span>
                    <span className="text-xs text-brand-700">View ledger →</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
