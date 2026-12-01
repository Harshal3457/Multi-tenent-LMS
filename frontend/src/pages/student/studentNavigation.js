import {
  LayoutDashboard,
  UserRound,
  BookOpen,
  ClipboardList,
  ChartNoAxesCombined,
} from "lucide-react";

export const studentNavigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Profile", icon: UserRound },
  { name: "My Courses", icon: BookOpen },
  { name: "Assessments", icon: ClipboardList },
  { name: "My Results", icon: ChartNoAxesCombined },
];

export const pageDescriptions = {
  "My Profile": "View your personal and admission information.",
  "My Courses": "Explore your enrolled courses and assigned teachers.",
  Assessments: "Review your assessment schedules and deadlines.",
  "My Results": "Track your marks and published academic results.",
};