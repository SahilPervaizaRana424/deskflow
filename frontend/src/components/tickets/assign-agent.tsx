'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useUsers } from '@/hooks/use-users';
import { useAssignTicket } from '@/hooks/use-tickets';

interface AssignAgentProps {
  ticketId: string;
  assignedToId?: string;
}

export function AssignAgent({ ticketId, assignedToId }: AssignAgentProps) {
  const { data, isLoading } = useUsers({ role: 'agent' });
  const assign = useAssignTicket();
  const [value, setValue] = useState(assignedToId ?? '');

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const agentId = e.target.value || null;
    setValue(e.target.value);
    const result = await assign.mutateAsync({ id: ticketId, agentId });
    toast.success(agentId ? `Assigned to ${result.assignedTo?.name}` : 'Unassigned');
  };

  return (
    <select
      value={value}
      onChange={handleChange}
      disabled={isLoading || assign.isPending}
      className="w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
      aria-label="Assign agent"
    >
      <option value="">Unassigned</option>
      {data?.users.map((agent) => (
        <option key={agent._id} value={agent._id}>
          {agent.name}
        </option>
      ))}
    </select>
  );
}
