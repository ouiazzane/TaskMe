export const roleConfig = {
  superAdmin: {
    canManageUsers: true,
    canManageTasks: true,
    canAssignTasks: true,
    canManageVehicles: true,
  },
  coordinateur: {
    canManageUsers: false,
    canManageTasks: true,
    canAssignTasks: true,
    canManageVehicles: false,
  },
  auditeur: {
    canManageUsers: false,
    canManageTasks: false,
    canAssignTasks: false,
    canManageVehicles: false,
  },
};
