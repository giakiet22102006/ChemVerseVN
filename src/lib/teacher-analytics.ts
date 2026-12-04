/**
 * CHEMVERSE VN — CLASSROOM KNOWLEDGE GAP HEATMAP & ANALYTICS SERVICE
 * Facade re-exporting types, misconception classifier, analytics generator, and demo seeder.
 */

export type {
  AtRiskStudentItem,
  ClassroomAnalyticsResponse,
  ClassroomOverviewStats,
  MisconceptionCategorySummary,
  StatementHeatmapItem,
  TopicHeatmapItem,
} from "./teacher-analytics/types";

export { classifyMisconception } from "./teacher-analytics/misconception-classifier";
export { generateClassroomAnalytics } from "./teacher-analytics/classroom-analytics";
export { ensureRealisticClassroomSubmissions } from "./teacher-analytics/demo-seeder";
