export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'USER' | 'ADMIN';
  preferences: UserPreferences;
  createdAt: Date;
  lastLoginAt: Date;
}

export interface UserPreferences {
  dietaryRestrictions: string[];
  units: 'metric' | 'imperial';
  notifications: {
    mealReminders: boolean;
    analysisComplete: boolean;
    weeklyReports: boolean;
  };
  privacy: {
    dataSharing: boolean;
    publicProfile: boolean;
  };
}