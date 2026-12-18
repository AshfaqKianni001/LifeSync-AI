/**
 * Security Rules Verification Specification for LifeSync AI.
 * Validates the "Dirty Dozen" adversarial payloads defined in security_spec.md
 * against firestore.rules invariants.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenCases: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Cross-User Transaction Read',
    operation: 'get',
    path: '/users/userA/transactions/tx1',
    auth: { uid: 'userB', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-User Document Vault List Scrape',
    operation: 'list',
    path: '/users/userA/documents',
    auth: { uid: 'userB', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity Spoofing on Transaction Create',
    operation: 'create',
    path: '/users/userA/transactions/tx2',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userB', type: 'expense', amount: 500 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on User Profile',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: { uid: 'userA', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unverified Email Write Attempt',
    operation: 'create',
    path: '/users/userA/tasks/t1',
    auth: { uid: 'userA', email_verified: false },
    payload: { ownerId: 'userA', title: 'Test', status: 'todo' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/users/userA/tasks/t2',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', title: 'Test', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable Owner Mutation on Update',
    operation: 'update',
    path: '/users/userA/tasks/t1',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Type Poisoning on Amount',
    operation: 'update',
    path: '/users/userA/transactions/tx1',
    auth: { uid: 'userA', email_verified: true },
    payload: { amount: 'malicious_string' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Path ID Poisoning',
    operation: 'create',
    path: `/users/userA/tasks/${'x'.repeat(200)}`,
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', title: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Non-Member Family Item Read',
    operation: 'get',
    path: '/families/fam1/items/item1',
    auth: { uid: 'outsider', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Family Member Role Self-Escalation',
    operation: 'update',
    path: '/families/fam1/members/userB',
    auth: { uid: 'userB', email_verified: true },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Vault Oversized Payload DoS',
    operation: 'create',
    path: '/users/userA/documents/doc1',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', extractedText: 'A'.repeat(9000) },
    expected: 'PERMISSION_DENIED',
  },
];
