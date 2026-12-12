"use client";

import dynamic from "next/dynamic";

const Charts = {
  RevenueAreaChart: dynamic(
    () => import("@/components/admin/DashboardCharts").then((m) => m.RevenueAreaChart),
    { ssr: false, loading: () => <div className="h-44 animate-pulse rounded-xl bg-white/5" /> },
  ),
  OrdersBarChart: dynamic(
    () => import("@/components/admin/DashboardCharts").then((m) => m.OrdersBarChart),
    { ssr: false, loading: () => <div className="h-44 animate-pulse rounded-xl bg-white/5" /> },
  ),
  StatusDonut: dynamic(
    () => import("@/components/admin/DashboardCharts").then((m) => m.StatusDonut),
    { ssr: false, loading: () => <div className="h-48 animate-pulse rounded-xl bg-white/5" /> },
  ),
  ProgressList: dynamic(
    () => import("@/components/admin/DashboardCharts").then((m) => m.ProgressList),
    { ssr: false, loading: () => <div className="h-40 animate-pulse rounded-xl bg-white/5" /> },
  ),
};

export const DeferredRevenueAreaChart = Charts.RevenueAreaChart;
export const DeferredOrdersBarChart = Charts.OrdersBarChart;
export const DeferredStatusDonut = Charts.StatusDonut;
export const DeferredProgressList = Charts.ProgressList;
