import {
  LuActivity, LuAward, LuBuilding2, LuClipboardCheck, LuClock, LuFileText, LuFolderCheck, LuGraduationCap,
  LuHistory, LuInbox, LuLayoutGrid, LuListChecks, LuMessageSquare, LuNotebookPen, LuSend, LuSettings,
  LuShieldCheck, LuUndo2, LuUserCog, LuUsers,
} from 'react-icons/lu';
import { ROLES } from '../data/mockData';

export const ROLE_HOME = {
  [ROLES.STUDENT]: '/student',
  [ROLES.COORDINATOR]: '/coordinator',
  [ROLES.CHAIRPERSON]: '/chair',
  [ROLES.OVCAA]: '/ovcaa',
  [ROLES.OVCSAS]: '/ovcsas',
  [ROLES.SUPERVISOR]: '/supervisor',
};

// Small heading above each role's menu, as in the revised prototypes.
export const NAV_LABEL = {
  [ROLES.STUDENT]: 'Workspace',
  [ROLES.COORDINATOR]: 'Coordinator',
  [ROLES.CHAIRPERSON]: 'Chairperson',
  [ROLES.OVCAA]: 'OVCAA',
  [ROLES.OVCSAS]: 'OVCSAS',
  [ROLES.SUPERVISOR]: 'HTE Supervisor',
};

// Sidebar menu of each role, following the revised prototypes (December 2026).
// end:    match the path exactly (only the Dashboard needs this)
// badge:  key of the red count from navCounts() in utils/shell.js
// mobile: short label for the phone bottom bar (the first 4 items that have one)
export const NAV = {
  [ROLES.STUDENT]: [
    { to: '/student', label: 'Dashboard', icon: LuLayoutGrid, end: true, mobile: 'Home' },
    { to: '/student/requirements', label: 'Requirements', icon: LuFolderCheck, badge: 'requirements', mobile: 'Docs' },
    { to: '/student/htes', label: 'HTE Directory', icon: LuBuilding2, mobile: 'HTEs' },
    { to: '/student/dtr', label: 'DTR & Journal', icon: LuClock, badge: 'dtr', mobile: 'DTR' },
    { to: '/student/settings', label: 'Settings', icon: LuSettings },
  ],
  [ROLES.SUPERVISOR]: [
    { to: '/supervisor', label: 'Dashboard', icon: LuLayoutGrid, end: true, mobile: 'Home' },
    { to: '/supervisor/dtr', label: 'Time Records', icon: LuClock, badge: 'dtr', mobile: 'Time' },
    { to: '/supervisor/reports', label: 'Weekly Reports', icon: LuNotebookPen, badge: 'reports', mobile: 'Reports' },
    { to: '/supervisor/feedback', label: 'Feedback', icon: LuMessageSquare },
    { to: '/supervisor/evaluation', label: 'Evaluation', icon: LuClipboardCheck, mobile: 'Evaluate' },
    { to: '/supervisor/settings', label: 'Settings', icon: LuSettings },
  ],
  [ROLES.COORDINATOR]: [
    { to: '/coordinator', label: 'Dashboard', icon: LuLayoutGrid, end: true, mobile: 'Home' },
    { to: '/coordinator/requirements-setup', label: 'Requirements Setup', icon: LuListChecks },
    { to: '/coordinator/students', label: 'Students', icon: LuUsers, badge: 'students', mobile: 'Students' },
    { to: '/coordinator/reports', label: 'DTR & Weekly Reports', icon: LuNotebookPen, badge: 'reports', mobile: 'Reports' },
    { to: '/coordinator/so', label: 'SO Requirements', icon: LuSend, badge: 'so' },
    { to: '/coordinator/htes', label: 'HTEs & MOAs', icon: LuBuilding2, badge: 'htes' },
    { to: '/coordinator/monitoring', label: 'Monitoring & Issues', icon: LuActivity },
    { to: '/coordinator/grades', label: 'Grades & Release', icon: LuAward, badge: 'grades', mobile: 'Grades' },
    { to: '/coordinator/sip', label: 'SIP Reports', icon: LuFileText },
    { to: '/coordinator/settings', label: 'Settings', icon: LuSettings },
  ],
  [ROLES.CHAIRPERSON]: [
    { to: '/chair', label: 'Dashboard', icon: LuLayoutGrid, end: true, mobile: 'Home' },
    { to: '/chair/requirements', label: 'Requirements', icon: LuFolderCheck, mobile: 'Docs' },
    { to: '/chair/students', label: 'Students', icon: LuUsers, mobile: 'Students' },
    { to: '/chair/evaluations', label: 'Evaluations', icon: LuClipboardCheck },
    { to: '/chair/htes', label: 'HTEs & MOAs', icon: LuBuilding2, badge: 'htes', mobile: 'HTEs' },
    { to: '/chair/sip', label: 'SIP Report Drafts', icon: LuFileText },
    { to: '/chair/settings', label: 'Settings', icon: LuSettings },
  ],
  [ROLES.OVCSAS]: [
    { to: '/ovcsas', label: 'Dashboard', icon: LuLayoutGrid, end: true, mobile: 'Home' },
    { to: '/ovcsas/verify', label: 'To Verify', icon: LuInbox, badge: 'verify', mobile: 'Verify' },
    { to: '/ovcsas/packets', label: 'SO Packets', icon: LuSend, mobile: 'Packets' },
    { to: '/ovcsas/students', label: 'Students', icon: LuUsers, mobile: 'Students' },
    { to: '/ovcsas/returned', label: 'Returned & Originals', icon: LuUndo2 },
    { to: '/ovcsas/activity', label: 'My Activity', icon: LuHistory },
    { to: '/ovcsas/settings', label: 'Settings', icon: LuSettings },
  ],
  [ROLES.OVCAA]: [
    { to: '/ovcaa', label: 'Dashboard', icon: LuLayoutGrid, end: true, mobile: 'Home' },
    { to: '/ovcaa/programs', label: 'Programs', icon: LuGraduationCap, mobile: 'Programs' },
    { to: '/ovcaa/packets', label: 'SO Packets', icon: LuSend, mobile: 'Packets' },
    { to: '/ovcaa/htes', label: 'HTEs & MOAs', icon: LuBuilding2, badge: 'htes' },
    { to: '/ovcaa/evaluations', label: 'Evaluations', icon: LuClipboardCheck },
    { to: '/ovcaa/sip', label: 'SIP Reports', icon: LuFileText, mobile: 'Reports' },
    { to: '/ovcaa/accounts', label: 'User Accounts', icon: LuUserCog },
    { to: '/ovcaa/audit', label: 'Audit Log', icon: LuShieldCheck },
    { to: '/ovcaa/settings', label: 'Settings', icon: LuSettings },
  ],
};
