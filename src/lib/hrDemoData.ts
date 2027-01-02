import type { HrDemoSnapshot } from './hrAlphaContracts';

/** Fixed fictional fixture; callers receive a fresh snapshot for reset. */
export const createHrDemoSnapshot = (): HrDemoSnapshot => ({
  activities: [
    { id: 'activity-review', titleKey: 'hrAlpha.demo.activity.review', detailKey: 'hrAlpha.demo.activity.reviewDetail', status: 'pending', target: 'recruiting' },
    { id: 'activity-interview', titleKey: 'hrAlpha.demo.activity.interview', detailKey: 'hrAlpha.demo.activity.interviewDetail', status: 'inProgress', target: 'recruiting' },
    { id: 'activity-process', titleKey: 'hrAlpha.demo.activity.process', detailKey: 'hrAlpha.demo.activity.processDetail', status: 'pending', target: 'processManagement' },
  ],
  positions: [
    { id: 'position-01', titleKey: 'hrAlpha.demo.position.peoplePartner', departmentKey: 'hrAlpha.demo.department.people', status: 'open' },
    { id: 'position-02', titleKey: 'hrAlpha.demo.position.recruitingLead', departmentKey: 'hrAlpha.demo.department.talent', status: 'review' },
    { id: 'position-03', titleKey: 'hrAlpha.demo.position.learningPartner', departmentKey: 'hrAlpha.demo.department.development', status: 'draft' },
  ],
  processes: [
    { id: 'process-hiring', titleKey: 'hrAlpha.demo.process.hiring', status: 'inProgress', stepCount: 4 },
    { id: 'process-onboarding', titleKey: 'hrAlpha.demo.process.onboarding', status: 'pending', stepCount: 3 },
  ],
});
