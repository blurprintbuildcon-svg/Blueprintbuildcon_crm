export const CRM_MODULES = [
  { key: "dashboard", label: "Dashboard", href: "/employee/dashboard" },
  { key: "data", label: "Data", href: "/data" },
  { key: "bulkData", label: "Bulk Data", href: "/data/bulk-upload" },
  { key: "uploadCsv", label: "Upload CSV", href: "/upload-csv" },
  { key: "leadManagement", label: "Lead Management", href: "/lead-management" },
  { key: "campaigns", label: "Campaigns", href: "/lead-management/campaigns" },
  { key: "followUps", label: "Follow-ups", href: "/lead-management/follow-ups" },
];

export const PERMISSION_ACTIONS = [
  { key: "view", label: "View" },
  { key: "create", label: "Create" },
  { key: "edit", label: "Edit" },
  { key: "delete", label: "Delete" },
  { key: "export", label: "Export" },
];

export function emptyPermissions() {
  const perms = {};
  for (const mod of CRM_MODULES) {
    perms[mod.key] = {
      view: mod.key === "dashboard",
      create: false,
      edit: false,
      delete: false,
      export: false,
    };
  }
  return perms;
}

export const PERMISSION_TEMPLATES = {
  viewer: {
    label: "View Only",
    permissions: {
      dashboard: { view: true, create: false, edit: false, delete: false, export: false },
      data: { view: true, create: false, edit: false, delete: false, export: false },
      bulkData: { view: false, create: false, edit: false, delete: false, export: false },
      uploadCsv: { view: false, create: false, edit: false, delete: false, export: false },
      leadManagement: { view: true, create: false, edit: false, delete: false, export: false },
      campaigns: { view: true, create: false, edit: false, delete: false, export: false },
      followUps: { view: true, create: false, edit: false, delete: false, export: false },
    },
  },
  telecaller: {
    label: "Telecaller",
    permissions: {
      dashboard: { view: true, create: false, edit: false, delete: false, export: false },
      data: { view: true, create: false, edit: true, delete: false, export: false },
      bulkData: { view: false, create: false, edit: false, delete: false, export: false },
      uploadCsv: { view: false, create: false, edit: false, delete: false, export: false },
      leadManagement: { view: true, create: true, edit: true, delete: false, export: false },
      campaigns: { view: false, create: false, edit: false, delete: false, export: false },
      followUps: { view: true, create: true, edit: true, delete: false, export: false },
    },
  },
  sales: {
    label: "Sales Executive",
    permissions: {
      dashboard: { view: true, create: false, edit: false, delete: false, export: false },
      data: { view: true, create: true, edit: true, delete: false, export: true },
      bulkData: { view: true, create: true, edit: false, delete: false, export: false },
      uploadCsv: { view: true, create: true, edit: false, delete: false, export: false },
      leadManagement: { view: true, create: true, edit: true, delete: false, export: true },
      campaigns: { view: true, create: false, edit: false, delete: false, export: false },
      followUps: { view: true, create: true, edit: true, delete: false, export: true },
    },
  },
  manager: {
    label: "Team Manager",
    permissions: {
      dashboard: { view: true, create: false, edit: false, delete: false, export: true },
      data: { view: true, create: true, edit: true, delete: true, export: true },
      bulkData: { view: true, create: true, edit: true, delete: false, export: true },
      uploadCsv: { view: true, create: true, edit: true, delete: false, export: true },
      leadManagement: { view: true, create: true, edit: true, delete: true, export: true },
      campaigns: { view: true, create: true, edit: true, delete: false, export: true },
      followUps: { view: true, create: true, edit: true, delete: true, export: true },
    },
  },
};

export function hasPermission(session, moduleKey, action = "view") {
  if (!session) return false;
  if (session.role === "admin") return true;
  return Boolean(session.permissions?.[moduleKey]?.[action]);
}
