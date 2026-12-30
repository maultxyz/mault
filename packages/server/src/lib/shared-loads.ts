export function createSharedLoads<T>(): (key: string, load: () => Promise<T>) => Promise<T> {
  const loadingByKey = new Map<string, Promise<T>>();
  return (key, load) => {
    const alreadyLoading = loadingByKey.get(key);
    if (alreadyLoading) return alreadyLoading;
    const loading = load().finally(() => loadingByKey.delete(key));
    loadingByKey.set(key, loading);
    return loading;
  };
}
