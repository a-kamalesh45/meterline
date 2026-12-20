import { reports, suggestions } from "@/mocks/reports";

export const getReports = () => reports;
export const getReport = (id: string) =>
  reports.find((report) => report.id === id);
export const getSampleSuggestions = () => suggestions;
