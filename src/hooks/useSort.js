//hooks/useSort.js
import { useMemo, useState } from "react";

export function useSort(data = [], defaultKey = null, defaultDir = "asc") {
  const [sortConfig, setSortConfig] = useState(
    defaultKey ? { key: defaultKey, direction: defaultDir } : null
  );

  const requestSort = (key) => {
    setSortConfig((prev) => {
      if (!prev || prev.key !== key) return { key, direction: "asc" };
      if (prev.direction === "asc") return { key, direction: "desc" };
      return null;
    });
  };

  const sorted = useMemo(() => {
    if (!sortConfig) return data;

    const getValue = (obj, path) =>
      path.split(".").reduce((acc, key) => acc?.[key], obj) ?? "";

    return [...data].sort((a, b) => {
      let aVal = getValue(a, sortConfig.key);
      let bVal = getValue(b, sortConfig.key);

      if (typeof aVal === "string" && !Number.isNaN(Date.parse(aVal))) {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      }

      if (typeof aVal === "string") aVal = aVal.toLowerCase();
      if (typeof bVal === "string") bVal = bVal.toLowerCase();

      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [data, sortConfig]);

  const getSortIcon = (key) => {
    if (!sortConfig || sortConfig.key !== key) return "↕";
    return sortConfig.direction === "asc" ? "▲" : "▼";
  };

  return { sorted, sortConfig, requestSort, getSortIcon };
}
