export enum Feature {
  ORDERS = 'orders',
  ORDER_EXTENSION = 'order-extension',
  CUSTOM_ORDER = 'custom-order',
  BANNERS = 'banners',
  ATTENDANCE = 'attendance',
  ATTENDANCE_GEOFENCE = 'attendance-geofence',
  REPORTS = 'reports',
  THEMING = 'theming',
}

export type FeatureCatalogEntry = {
  key: Feature;
  labelKey: string;
  descriptionKey: string;
};

export const FEATURE_CATALOG: FeatureCatalogEntry[] = [
  {
    key: Feature.ORDERS,
    labelKey: 'feature-orders-label',
    descriptionKey: 'feature-orders-description',
  },
  {
    key: Feature.ORDER_EXTENSION,
    labelKey: 'feature-order-extension-label',
    descriptionKey: 'feature-order-extension-description',
  },
  {
    key: Feature.CUSTOM_ORDER,
    labelKey: 'feature-custom-order-label',
    descriptionKey: 'feature-custom-order-description',
  },
  {
    key: Feature.BANNERS,
    labelKey: 'feature-banners-label',
    descriptionKey: 'feature-banners-description',
  },
  {
    key: Feature.ATTENDANCE,
    labelKey: 'feature-attendance-label',
    descriptionKey: 'feature-attendance-description',
  },
  {
    key: Feature.ATTENDANCE_GEOFENCE,
    labelKey: 'feature-attendance-geofence-label',
    descriptionKey: 'feature-attendance-geofence-description',
  },
  {
    key: Feature.REPORTS,
    labelKey: 'feature-reports-label',
    descriptionKey: 'feature-reports-description',
  },
  {
    key: Feature.THEMING,
    labelKey: 'feature-theming-label',
    descriptionKey: 'feature-theming-description',
  },
];

export const hasFeature = (features: string[], feature: Feature): boolean =>
  features.includes(feature);

export const FEATURE_DEPENDENCIES: Partial<Record<Feature, Feature[]>> = {
  [Feature.ORDER_EXTENSION]: [Feature.ORDERS],
  [Feature.CUSTOM_ORDER]: [Feature.ORDERS],
  [Feature.REPORTS]: [Feature.ORDERS],
  [Feature.ATTENDANCE_GEOFENCE]: [Feature.ATTENDANCE],
};

export const getMissingDependencies = (
  feature: Feature,
  features: string[]
): Feature[] => {
  const deps = FEATURE_DEPENDENCIES[feature] ?? [];
  return deps.filter((dep) => !features.includes(dep));
};

export const dependenciesMet = (
  feature: Feature,
  features: string[]
): boolean => getMissingDependencies(feature, features).length === 0;

export const applyFeatureToggle = (
  current: string[],
  key: Feature,
  enabled: boolean
): string[] => {
  if (enabled) {
    if (!dependenciesMet(key, current)) return current;
    return current.includes(key) ? current : [...current, key];
  }
  const toRemove = new Set<string>([key]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const feature of Object.keys(FEATURE_DEPENDENCIES) as Feature[]) {
      if (toRemove.has(feature)) continue;
      const deps = FEATURE_DEPENDENCIES[feature] ?? [];
      if (deps.some((dep) => toRemove.has(dep))) {
        toRemove.add(feature);
        changed = true;
      }
    }
  }
  return current.filter((feature) => !toRemove.has(feature));
};

const FEATURE_LANDING_ROUTE: Partial<Record<Feature, string>> = {
  [Feature.ORDERS]: '/dashboard',
  [Feature.ATTENDANCE]: '/attendance',
  [Feature.REPORTS]: '/reports',
};

export const firstEnabledModuleRoute = (features: string[]): string => {
  for (const { key } of FEATURE_CATALOG) {
    const route = FEATURE_LANDING_ROUTE[key];
    if (route && features.includes(key)) return route;
  }
  return '/profile';
};

export const offersCustomOrders = (
  features: string[] | null | undefined
): boolean =>
  Boolean(features?.includes(Feature.CUSTOM_ORDER));
