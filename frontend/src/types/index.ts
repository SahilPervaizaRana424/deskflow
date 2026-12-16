// ─── Tenant ───────────────────────────────────────────────────────────────────
export interface Tenant {
  _id: string;
  name: string;
  slug: string;
  plan: 'free' | 'pro' | 'enterprise';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── User ─────────────────────────────────────────────────────────────────────
export type UserRole = 'admin' | 'agent' | 'customer';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Ticket ───────────────────────────────────────────────────────────────────
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Ticket {
  _id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdBy: Pick<User, '_id' | 'name' | 'email'>;
  assignedTo: Pick<User, '_id' | 'name' | 'email'> | null;
  tags: string[];
  resolvedAt: string | null;
  closedAt: string | null;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Comment ──────────────────────────────────────────────────────────────────
export interface Comment {
  _id: string;
  ticketId: string;
  author: Pick<User, '_id' | 'name' | 'email'>;
  body: string;
  isInternal: boolean;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Plans ────────────────────────────────────────────────────────────────────
export interface Plan {
  id: 'free' | 'pro' | 'enterprise';
  name: string;
  price: number | null;
  billingPeriod: 'month' | 'custom';
  features: string[];
  limits: {
    agents: number | null;
    tickets: number | null;
  };
}

// ─── Stats ────────────────────────────────────────────────────────────────────
export interface Stats {
  tickets: {
    total: number;
    byStatus: {
      open: number;
      in_progress: number;
      resolved: number;
      closed: number;
    };
    byPriority: Record<string, number>;
  };
  recentTickets: Array<{
    _id: string;
    title: string;
    status: TicketStatus;
    priority: TicketPriority;
    createdAt: string;
    createdBy: { name: string };
  }>;
  agents: {
    topByOpenTickets: Array<{
      _id: string;
      openCount: number;
      agent: { name: string; email: string };
    }>;
  };
  users: { total: number };
}

// ─── Pagination ───────────────────────────────────────────────────────────────
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ─── API Response Wrappers ────────────────────────────────────────────────────
export interface ApiSuccess<T> {
  status: 'success';
  data: T;
}

export interface ApiError {
  status: 'error';
  message: string;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export interface Session {
  user: User;
  accessToken: string;
  refreshToken: string;
  tenantSlug: string;
}

// ─── Status transition map ────────────────────────────────────────────────────
export const STATUS_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  open: ['in_progress', 'closed'],
  in_progress: ['resolved', 'open'],
  resolved: ['closed', 'open'],
  closed: ['open'],
};
