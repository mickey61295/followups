export interface AdminUser {
  uid: string;
  email: string;
  displayName: string;
  role: 'ADMIN';
  securityLevel: 'FULL' | 'LIMITED';
}

export interface AdminPermissions {
  canManageUsers: boolean;
  canViewAnalytics: boolean;
  canManageSystem: boolean;
  canExportData: boolean;
}