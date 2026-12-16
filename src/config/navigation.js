import {
  LuLayoutDashboard, LuPaperclip, LuFileText, LuGraduationCap, LuMap, LuClipboardCheck,
  LuBuilding2, LuChartBar, LuFileSpreadsheet, LuUsers, LuShieldCheck, LuClock, LuBookOpen,
  LuStar, LuSettings, LuInbox,
} from 'react-icons/lu';
import { ROLES } from '../data/mockData';

// Sidebar menus per role — follows the SRS Section 9.6 prototype menus.
export const ROLE_HOME = {
  [ROLES.STUDENT]: '/student',
  [ROLES.COORDINATOR]: '/coordinator',
  [ROLES.CHAIRPERSON]: '/chair',
  [ROLES.OVCAA]: '/ovcaa',
  [ROLES.OVCSAS]: '/ovcsas',
  [ROLES.SUPERVISOR]: '/supervisor',
};

export const NAV = {
  [ROLES.COORDINATOR]: [
    { to: '/coordinator', label: 'Dashboard', icon: LuLayoutDashboard, end: true },
    { to: '/coordinator/pre-internship', label: 'Pre-Internship', icon: LuPaperclip },
    { to: '/coordinator/monitoring', label: 'Monitoring & DTR', icon: LuFileText },
    { to: '/coordinator/grading', label: 'Grading & SIP Reports', icon: LuGraduationCap },
    { to: '/coordinator/moa-hte', label: 'MOA & HTEs', icon: LuMap },
  ],
  [ROLES.CHAIRPERSON]: [
    { to: '/chair', label: 'Dashboard', icon: LuLayoutDashboard, end: true },
    { to: '/chair/requirements', label: 'Requirements & TOR', icon: LuClipboardCheck },
    { to: '/chair/moas', label: 'Program MOAs', icon: LuBuilding2 },
    { to: '/chair/evaluations', label: 'HTE Evaluation', icon: LuChartBar },
    { to: '/chair/reports', label: 'Draft SIP Report', icon: LuFileSpreadsheet },
  ],
  [ROLES.OVCAA]: [
    { to: '/ovcaa', label: 'Dashboard', icon: LuLayoutDashboard, end: true },
    { to: '/ovcaa/requirements', label: 'Requirements Oversight', icon: LuClipboardCheck },
    { to: '/ovcaa/moa-deployments', label: 'MOA & Deployments', icon: LuBuilding2 },
    { to: '/ovcaa/evaluations', label: 'Aggregated Evaluations', icon: LuChartBar },
    { to: '/ovcaa/reports', label: 'SIP Forms 03 & 04', icon: LuFileSpreadsheet },
    { to: '/ovcaa/users', label: 'User Accounts', icon: LuUsers },
  ],
  [ROLES.OVCSAS]: [
    { to: '/ovcsas', label: 'Dashboard', icon: LuLayoutDashboard, end: true },
    { to: '/ovcsas/documents', label: 'Pre-Deployment Docs', icon: LuShieldCheck },
  ],
  [ROLES.STUDENT]: [
    { to: '/student', label: 'Dashboard', icon: LuLayoutDashboard, end: true },
    { to: '/student/requirements', label: 'Requirements', icon: LuClipboardCheck },
    { to: '/student/hte-directory', label: 'HTE Directory', icon: LuBuilding2 },
    { to: '/student/dtr', label: 'DTR', icon: LuClock },
    { to: '/student/journal', label: 'Weekly Journal', icon: LuBookOpen },
    { to: '/student/rate-hte', label: 'Rate HTE', icon: LuStar },
    { to: '/student/settings', label: 'Settings', icon: LuSettings },
  ],
  [ROLES.SUPERVISOR]: [
    { to: '/supervisor', label: 'Dashboard', icon: LuLayoutDashboard, end: true },
    { to: '/supervisor/review', label: 'Pending Reviews', icon: LuInbox },
    { to: '/supervisor/evaluation', label: 'Evaluation Rubric', icon: LuStar },
  ],
};
