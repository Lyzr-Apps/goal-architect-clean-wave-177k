'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { FiTarget, FiPlus, FiTrash2, FiCopy, FiRefreshCw, FiChevronDown, FiChevronUp, FiCheck, FiX, FiClock, FiCalendar, FiUsers, FiZap, FiBookOpen, FiArrowLeft, FiActivity, FiHeart, FiStar, FiAward, FiTrendingUp, FiLoader } from 'react-icons/fi'

// ============================================================
// CONSTANTS
// ============================================================
const AGENT_ID = '6995995ef55ddf0ca0a37ecf'
const STORAGE_KEY = 'gropact_plans'

const TIMELINES = ['1 week', '2 weeks', '1 month', '3 months', '6 months', '1 year']
const GOAL_TYPES = ['fitness', 'career', 'learning', 'finance', 'wellness']
const RELATIONSHIPS = ['Friend', 'Coach', 'Partner', 'Family']

const LOADING_MESSAGES = [
  'Breaking down your goal...',
  'Crafting behavioral nudges...',
  'Building your weekly plan...',
  'Aligning your support team...',
]

// ============================================================
// TYPES
// ============================================================
interface MicroGoal {
  id: number
  title: string
  description: string
  estimated_duration: string
  deadline_day: string
  category: string
  connection_to_main_goal: string
}

interface Nudge {
  id: number
  title: string
  nudge_text: string
  science_behind_it: string
  implementation_tip: string
  deploy_timing: string
  technique_type: string
}

interface DayPlan {
  day_number: number
  day_name: string
  focus_area: string
  assigned_micro_goals: string[]
  time_allocation: string
  nudge_triggers: string[]
  notes: string
}

interface WeeklyPlan {
  weekly_overview: string
  days: DayPlan[]
  sustainability_tips: string
}

interface Supporter {
  name: string
  relationship: string
  check_in_focus: string
  check_in_frequency: string
  suggested_messages: string[]
  dos: string[]
  donts: string[]
  celebration_tips: string
  setback_guidance: string
}

interface SupporterPlaybook {
  supporters: Supporter[]
  general_tips: string
}

interface GoalPlan {
  goal_summary: string
  micro_goals: MicroGoal[]
  nudges: Nudge[]
  weekly_plan: WeeklyPlan
  supporter_playbook: SupporterPlaybook
}

interface SupporterInput {
  name: string
  relationship: string
}

interface PlanHistoryEntry {
  id: string
  goal: string
  plan: GoalPlan
  createdAt: string
  supporters: SupporterInput[]
}

// ============================================================
// SAMPLE DATA
// ============================================================
const SAMPLE_PLAN: GoalPlan = {
  goal_summary: 'Run a 5K race within 8 weeks, building endurance gradually while maintaining motivation through community support and behavioral nudges.',
  micro_goals: [
    { id: 1, title: 'Walk 30 Minutes Daily', description: 'Establish a baseline walking habit for the first 3 days to build cardiovascular readiness.', estimated_duration: '30 min/day', deadline_day: 'Day 3', category: 'fitness', connection_to_main_goal: 'Builds the aerobic base required for running.' },
    { id: 2, title: 'Run/Walk Intervals', description: 'Alternate between 2 minutes of running and 3 minutes of walking for 25 minutes.', estimated_duration: '25 min/session', deadline_day: 'Day 7', category: 'fitness', connection_to_main_goal: 'Transitions the body from walking to running gradually.' },
    { id: 3, title: 'Join a Running Group', description: 'Find a local or online running group for accountability and shared motivation.', estimated_duration: '1 hour', deadline_day: 'Day 5', category: 'wellness', connection_to_main_goal: 'Social accountability increases completion rates by 65%.' },
    { id: 4, title: 'Nutrition Plan Setup', description: 'Create a simple meal plan focusing on complex carbs, lean protein, and hydration targets.', estimated_duration: '45 min', deadline_day: 'Day 4', category: 'wellness', connection_to_main_goal: 'Proper fueling directly impacts running performance and recovery.' },
    { id: 5, title: 'Complete First 2K Run', description: 'Run 2 kilometers without stopping, at any comfortable pace.', estimated_duration: '15-20 min', deadline_day: 'Day 14', category: 'fitness', connection_to_main_goal: 'A milestone that proves readiness for longer distances.' },
  ],
  nudges: [
    { id: 1, title: 'Morning Shoe Placement', nudge_text: 'Place your running shoes by the bed each night so they are the first thing you see in the morning.', science_behind_it: 'Environmental cues reduce decision fatigue and leverage the "fresh start effect" identified in behavioral economics research.', implementation_tip: 'Pair this with laying out your running clothes the night before.', deploy_timing: 'Every evening before bed', technique_type: 'Environmental Design' },
    { id: 2, title: 'Two-Minute Rule', nudge_text: 'Commit to just putting on your shoes and stepping outside. You only need to walk for 2 minutes, then decide if you want to continue.', science_behind_it: 'The hardest part of habit formation is initiation. The two-minute rule lowers activation energy.', implementation_tip: 'Tell yourself: "I just need to get outside." Once moving, 90% of people continue.', deploy_timing: 'At scheduled run time', technique_type: 'Commitment Device' },
    { id: 3, title: 'Progress Photo Board', nudge_text: 'Take a selfie after each run and add it to a digital album or physical board to visualize your streak.', science_behind_it: 'Visual progress tracking activates the endowment effect, making you less likely to break a streak.', implementation_tip: 'Use your phone gallery to create a dedicated album called "5K Journey."', deploy_timing: 'After each run', technique_type: 'Progress Visualization' },
  ],
  weekly_plan: {
    weekly_overview: 'Week 1 focuses on establishing the habit loop: cue (shoes), routine (walk/run), reward (tracker update). Start easy and build momentum.',
    days: [
      { day_number: 1, day_name: 'Monday', focus_area: 'Foundation Walk', assigned_micro_goals: ['Walk 30 Minutes Daily'], time_allocation: '30 minutes (morning)', nudge_triggers: ['Morning Shoe Placement'], notes: 'Easy pace, focus on enjoying the movement.' },
      { day_number: 2, day_name: 'Tuesday', focus_area: 'Active Recovery', assigned_micro_goals: ['Walk 30 Minutes Daily', 'Nutrition Plan Setup'], time_allocation: '45 minutes total', nudge_triggers: ['Two-Minute Rule'], notes: 'Light walk plus meal planning session.' },
      { day_number: 3, day_name: 'Wednesday', focus_area: 'Walk Completion', assigned_micro_goals: ['Walk 30 Minutes Daily'], time_allocation: '30 minutes', nudge_triggers: ['Morning Shoe Placement', 'Progress Photo Board'], notes: 'Complete walking baseline. Celebrate this milestone!' },
      { day_number: 4, day_name: 'Thursday', focus_area: 'Community Day', assigned_micro_goals: ['Join a Running Group', 'Nutrition Plan Setup'], time_allocation: '1.5 hours', nudge_triggers: ['Two-Minute Rule'], notes: 'Research groups online, finalize nutrition plan.' },
      { day_number: 5, day_name: 'Friday', focus_area: 'First Intervals', assigned_micro_goals: ['Run/Walk Intervals'], time_allocation: '25 minutes', nudge_triggers: ['Morning Shoe Placement', 'Two-Minute Rule'], notes: 'First run/walk session. No pressure on pace.' },
      { day_number: 6, day_name: 'Saturday', focus_area: 'Long Walk', assigned_micro_goals: ['Walk 30 Minutes Daily'], time_allocation: '40 minutes', nudge_triggers: ['Progress Photo Board'], notes: 'Extended walk, explore a new route for variety.' },
      { day_number: 7, day_name: 'Sunday', focus_area: 'Rest & Reflect', assigned_micro_goals: [], time_allocation: '15 minutes (reflection)', nudge_triggers: ['Progress Photo Board'], notes: 'Review the week, adjust next week plan if needed.' },
    ],
    sustainability_tips: 'Listen to your body. If you feel overly fatigued, swap a run day for a walk day. Consistency matters more than intensity at this stage.',
  },
  supporter_playbook: {
    supporters: [
      {
        name: 'Alex',
        relationship: 'Friend',
        check_in_focus: 'Motivation and accountability for daily runs',
        check_in_frequency: 'Every 2 days',
        suggested_messages: [
          'Hey! Did you get your run in today? How did it feel?',
          'Remember why you started this. You have got this!',
          'Want to do a virtual run together this weekend?',
        ],
        dos: ['Celebrate small wins enthusiastically', 'Share your own fitness struggles to normalize setbacks', 'Ask open-ended questions about how they feel'],
        donts: ['Don\'t compare their progress to others', 'Don\'t give unsolicited training advice', 'Don\'t guilt-trip if they miss a day'],
        celebration_tips: 'Send a fun GIF or voice note when they hit a milestone. Suggest a post-5K celebration dinner.',
        setback_guidance: 'If they miss a few days, normalize it: "Rest is part of training. When do you want to get back out there?"',
      },
    ],
    general_tips: 'The best supporters ask questions instead of giving advice. Focus on the person\'s feelings and effort rather than just outcomes. Celebrate consistency over performance.',
  },
}

// ============================================================
// HELPER COMPONENTS
// ============================================================

function GlassCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-white/20 bg-white/75 backdrop-blur-[16px] shadow-md ${className}`}>
      {children}
    </div>
  )
}

function Badge({ children, variant = 'default', className = '' }: { children: React.ReactNode; variant?: 'default' | 'outline' | 'accent' | 'success' | 'warning'; className?: string }) {
  const variants: Record<string, string> = {
    default: 'bg-primary/10 text-primary border border-primary/20',
    outline: 'bg-transparent border border-border text-muted-foreground',
    accent: 'bg-accent/10 text-accent border border-accent/20',
    success: 'bg-green-50 text-green-700 border border-green-200',
    warning: 'bg-amber-50 text-amber-700 border border-amber-200',
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${variants[variant] ?? variants.default} ${className}`}>
      {children}
    </span>
  )
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
      {[0, 1, 2, 3].map((i) => (
        <GlassCard key={i} className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-5 bg-muted rounded w-1/3" />
            <div className="h-3 bg-muted rounded w-full" />
            <div className="h-3 bg-muted rounded w-5/6" />
            <div className="h-3 bg-muted rounded w-2/3" />
            <div className="space-y-2 mt-4">
              <div className="h-16 bg-muted rounded-lg" />
              <div className="h-16 bg-muted rounded-lg" />
              <div className="h-16 bg-muted rounded-lg" />
            </div>
          </div>
        </GlassCard>
      ))}
    </div>
  )
}

function LoadingOverlay({ messageIndex }: { messageIndex: number }) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="relative mb-6">
        <div className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
        <FiTarget className="absolute inset-0 m-auto w-6 h-6 text-primary" />
      </div>
      <p className="text-lg font-medium text-foreground mb-1">{LOADING_MESSAGES[messageIndex % LOADING_MESSAGES.length]}</p>
      <p className="text-sm text-muted-foreground">This may take a minute as our agents collaborate...</p>
      <SkeletonGrid />
    </div>
  )
}

function MicroGoalsPanel({ goals, checked, onToggle }: { goals: MicroGoal[]; checked: Record<number, boolean>; onToggle: (id: number) => void }) {
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const safeGoals = Array.isArray(goals) ? goals : []

  return (
    <GlassCard className="p-6 h-full flex flex-col">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
          <FiTarget className="w-4 h-4 text-primary" />
        </div>
        <h3 className="text-base font-semibold text-foreground">Micro-Goals</h3>
        <Badge variant="default">{safeGoals.length}</Badge>
      </div>
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {safeGoals.map((goal) => (
          <div key={goal?.id ?? Math.random()} className={`rounded-xl border p-3 transition-all duration-200 ${checked[goal?.id] ? 'bg-primary/5 border-primary/30' : 'bg-white/50 border-border hover:border-primary/20'}`}>
            <div className="flex items-start gap-3">
              <button onClick={() => onToggle(goal?.id)} className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-colors ${checked[goal?.id] ? 'bg-primary border-primary text-white' : 'border-input hover:border-primary'}`}>
                {checked[goal?.id] && <FiCheck className="w-3 h-3" />}
              </button>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${checked[goal?.id] ? 'line-through text-muted-foreground' : 'text-foreground'}`}>{goal?.title ?? 'Untitled'}</p>
                <p className="text-xs text-muted-foreground mt-1">{goal?.description ?? ''}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <Badge variant="outline"><FiClock className="w-3 h-3" /> {goal?.estimated_duration ?? ''}</Badge>
                  <Badge variant="warning"><FiCalendar className="w-3 h-3" /> {goal?.deadline_day ?? ''}</Badge>
                  <Badge variant="accent">{goal?.category ?? ''}</Badge>
                </div>
                {expandedId === goal?.id && (
                  <div className="mt-2 p-2 rounded-lg bg-primary/5 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">Connection: </span>{goal?.connection_to_main_goal ?? ''}
                  </div>
                )}
              </div>
              <button onClick={() => setExpandedId(expandedId === goal?.id ? null : goal?.id)} className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
                {expandedId === goal?.id ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  )
}

function NudgesPanel({ nudges }: { nudges: Nudge[] }) {
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const safeNudges = Array.isArray(nudges) ? nudges : []

  return (
    <GlassCard className="p-6 h-full flex flex-col">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
          <FiZap className="w-4 h-4 text-accent" />
        </div>
        <h3 className="text-base font-semibold text-foreground">Behavioral Nudges</h3>
        <Badge variant="accent">{safeNudges.length}</Badge>
      </div>
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {safeNudges.map((nudge) => (
          <div key={nudge?.id ?? Math.random()} className="rounded-xl border border-border bg-white/50 p-4 hover:border-accent/20 transition-all duration-200">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-medium text-foreground">{nudge?.title ?? 'Untitled'}</p>
                  <Badge variant="default">{nudge?.technique_type ?? ''}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{nudge?.nudge_text ?? ''}</p>
                <div className="flex items-center gap-1 mt-2">
                  <FiClock className="w-3 h-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">{nudge?.deploy_timing ?? ''}</span>
                </div>
              </div>
              <button onClick={() => setExpandedId(expandedId === nudge?.id ? null : nudge?.id)} className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0 mt-1">
                {expandedId === nudge?.id ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />}
              </button>
            </div>
            {expandedId === nudge?.id && (
              <div className="mt-3 space-y-2 border-t border-border pt-3">
                <div className="p-2.5 rounded-lg bg-blue-50/80">
                  <p className="text-xs font-medium text-blue-800 mb-0.5">Science Behind It</p>
                  <p className="text-xs text-blue-700">{nudge?.science_behind_it ?? ''}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-green-50/80">
                  <p className="text-xs font-medium text-green-800 mb-0.5">Implementation Tip</p>
                  <p className="text-xs text-green-700">{nudge?.implementation_tip ?? ''}</p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </GlassCard>
  )
}

function WeeklyPlanPanel({ plan }: { plan: WeeklyPlan | null }) {
  const safeDays = Array.isArray(plan?.days) ? plan.days : []
  return (
    <GlassCard className="p-6 h-full flex flex-col">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
          <FiCalendar className="w-4 h-4 text-blue-600" />
        </div>
        <h3 className="text-base font-semibold text-foreground">Weekly Plan</h3>
      </div>
      {plan?.weekly_overview && (
        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{plan.weekly_overview}</p>
      )}
      <div className="flex-1 overflow-x-auto pb-2">
        <div className="flex gap-3 min-w-max">
          {safeDays.map((day) => (
            <div key={day?.day_number ?? Math.random()} className="w-44 flex-shrink-0 rounded-xl border border-border bg-white/60 p-3 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-primary">{day?.day_name ?? ''}</span>
                <span className="text-[10px] text-muted-foreground">Day {day?.day_number ?? ''}</span>
              </div>
              <p className="text-xs font-medium text-foreground mb-1.5">{day?.focus_area ?? ''}</p>
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-2">
                <FiClock className="w-3 h-3" />
                <span>{day?.time_allocation ?? ''}</span>
              </div>
              {Array.isArray(day?.assigned_micro_goals) && day.assigned_micro_goals.length > 0 && (
                <div className="mb-2">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-1">Goals</p>
                  {day.assigned_micro_goals.map((g, i) => (
                    <div key={i} className="flex items-start gap-1 mb-0.5">
                      <FiCheck className="w-3 h-3 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-[11px] text-foreground">{g}</span>
                    </div>
                  ))}
                </div>
              )}
              {Array.isArray(day?.nudge_triggers) && day.nudge_triggers.length > 0 && (
                <div className="mb-2">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-1">Nudges</p>
                  {day.nudge_triggers.map((n, i) => (
                    <div key={i} className="flex items-start gap-1 mb-0.5">
                      <FiZap className="w-3 h-3 text-amber-500 mt-0.5 flex-shrink-0" />
                      <span className="text-[11px] text-muted-foreground">{n}</span>
                    </div>
                  ))}
                </div>
              )}
              {day?.notes && (
                <p className="text-[10px] text-muted-foreground italic border-t border-border pt-1.5 mt-1.5">{day.notes}</p>
              )}
            </div>
          ))}
        </div>
      </div>
      {plan?.sustainability_tips && (
        <div className="mt-4 p-3 rounded-lg bg-green-50/80 border border-green-200">
          <div className="flex items-center gap-1.5 mb-1">
            <FiHeart className="w-3.5 h-3.5 text-green-600" />
            <span className="text-xs font-medium text-green-800">Sustainability Tips</span>
          </div>
          <p className="text-xs text-green-700">{plan.sustainability_tips}</p>
        </div>
      )}
    </GlassCard>
  )
}

function SupporterPanel({ playbook }: { playbook: SupporterPlaybook | null }) {
  const safeSupporters = Array.isArray(playbook?.supporters) ? playbook.supporters : []
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null)

  return (
    <GlassCard className="p-6 h-full flex flex-col">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
          <FiUsers className="w-4 h-4 text-purple-600" />
        </div>
        <h3 className="text-base font-semibold text-foreground">Supporter Playbook</h3>
        <Badge variant="outline">{safeSupporters.length}</Badge>
      </div>
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {safeSupporters.map((supporter, idx) => (
          <div key={idx} className="rounded-xl border border-border bg-white/50 p-4 hover:border-purple-200 transition-all duration-200">
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-foreground">{supporter?.name ?? 'Supporter'}</p>
                  <Badge variant="default">{supporter?.relationship ?? ''}</Badge>
                </div>
                <div className="flex items-center gap-3 mt-1.5">
                  <span className="text-xs text-muted-foreground">{supporter?.check_in_focus ?? ''}</span>
                </div>
                <div className="flex items-center gap-1 mt-1">
                  <FiClock className="w-3 h-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Check in: {supporter?.check_in_frequency ?? ''}</span>
                </div>
              </div>
              <button onClick={() => setExpandedIdx(expandedIdx === idx ? null : idx)} className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
                {expandedIdx === idx ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {expandedIdx === idx && (
              <div className="mt-3 space-y-3 border-t border-border pt-3">
                {Array.isArray(supporter?.suggested_messages) && supporter.suggested_messages.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-foreground mb-1.5">Suggested Messages</p>
                    {supporter.suggested_messages.map((msg, mi) => (
                      <div key={mi} className="flex items-start gap-2 mb-1.5">
                        <div className="w-1 h-full min-h-[16px] rounded bg-primary/30 flex-shrink-0" />
                        <p className="text-xs text-muted-foreground italic">{msg}</p>
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-xs font-medium text-green-700 mb-1">Do&apos;s</p>
                    {Array.isArray(supporter?.dos) && supporter.dos.map((d, di) => (
                      <div key={di} className="flex items-start gap-1.5 mb-1">
                        <FiCheck className="w-3 h-3 text-green-600 mt-0.5 flex-shrink-0" />
                        <span className="text-[11px] text-muted-foreground">{d}</span>
                      </div>
                    ))}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-red-700 mb-1">Don&apos;ts</p>
                    {Array.isArray(supporter?.donts) && supporter.donts.map((d, di) => (
                      <div key={di} className="flex items-start gap-1.5 mb-1">
                        <FiX className="w-3 h-3 text-red-500 mt-0.5 flex-shrink-0" />
                        <span className="text-[11px] text-muted-foreground">{d}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {supporter?.celebration_tips && (
                  <div className="p-2 rounded-lg bg-amber-50/80">
                    <p className="text-xs font-medium text-amber-800 mb-0.5"><FiStar className="w-3 h-3 inline mr-1" />Celebration Tips</p>
                    <p className="text-xs text-amber-700">{supporter.celebration_tips}</p>
                  </div>
                )}
                {supporter?.setback_guidance && (
                  <div className="p-2 rounded-lg bg-blue-50/80">
                    <p className="text-xs font-medium text-blue-800 mb-0.5"><FiHeart className="w-3 h-3 inline mr-1" />Setback Guidance</p>
                    <p className="text-xs text-blue-700">{supporter.setback_guidance}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      {playbook?.general_tips && (
        <div className="mt-4 p-3 rounded-lg bg-purple-50/80 border border-purple-200">
          <p className="text-xs font-medium text-purple-800 mb-0.5">General Tips</p>
          <p className="text-xs text-purple-700">{playbook.general_tips}</p>
        </div>
      )}
    </GlassCard>
  )
}

function AgentInfoFooter({ isActive }: { isActive: boolean }) {
  const agents = [
    { name: 'Goal Architect Manager', purpose: 'Coordinates all sub-agents', id: '6995995ef55ddf0ca0a37ecf' },
    { name: 'Micro-Goal Agent', purpose: 'Breaks goals into micro-goals', id: '69959943fb431181b8a336c1' },
    { name: 'Behavioral Nudge Agent', purpose: 'Designs behavioral nudges', id: '6995994334d23932693a7fea' },
    { name: 'Weekly Plan Agent', purpose: 'Creates weekly schedule', id: '699599443e14d1dede75f369' },
    { name: 'Supporter Alignment Agent', purpose: 'Builds supporter playbooks', id: '699599440011f1752bbed0dc' },
  ]
  return (
    <div className="mt-8 mb-4">
      <GlassCard className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <FiActivity className="w-4 h-4 text-primary" />
          <span className="text-xs font-semibold text-foreground">Agent Network</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {agents.map((a) => (
            <div key={a.id} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white/50 border border-border">
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isActive ? 'bg-amber-400 animate-pulse' : 'bg-green-500'}`} />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-foreground truncate">{a.name}</p>
                <p className="text-[10px] text-muted-foreground truncate">{a.purpose}</p>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  )
}

// ============================================================
// MAIN PAGE COMPONENT
// ============================================================
export default function Page() {
  // View: 'input' | 'results' | 'history'
  const [view, setView] = useState<'input' | 'results' | 'history'>('input')

  // Input form state
  const [goal, setGoal] = useState('')
  const [timeline, setTimeline] = useState('1 month')
  const [currentHabits, setCurrentHabits] = useState('')
  const [selectedTypes, setSelectedTypes] = useState<string[]>([])
  const [supporters, setSupporters] = useState<SupporterInput[]>([])

  // Result state
  const [planData, setPlanData] = useState<GoalPlan | null>(null)
  const [checkedGoals, setCheckedGoals] = useState<Record<number, boolean>>({})

  // Loading & error
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0)

  // History
  const [history, setHistory] = useState<PlanHistoryEntry[]>([])
  const [viewingHistoryPlan, setViewingHistoryPlan] = useState<PlanHistoryEntry | null>(null)

  // Copy feedback
  const [copied, setCopied] = useState(false)

  // Sample data toggle
  const [showSample, setShowSample] = useState(false)

  // Loading message rotation
  const loadingInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (loading) {
      setLoadingMsgIdx(0)
      loadingInterval.current = setInterval(() => {
        setLoadingMsgIdx((prev) => (prev + 1) % LOADING_MESSAGES.length)
      }, 3000)
    } else {
      if (loadingInterval.current) {
        clearInterval(loadingInterval.current)
        loadingInterval.current = null
      }
    }
    return () => {
      if (loadingInterval.current) clearInterval(loadingInterval.current)
    }
  }, [loading])

  // Load history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) setHistory(parsed)
      }
    } catch {
      // ignore
    }
  }, [])

  const saveHistory = useCallback((entries: PlanHistoryEntry[]) => {
    setHistory(entries)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
    } catch {
      // ignore
    }
  }, [])

  // Toggle goal type
  const toggleType = (t: string) => {
    setSelectedTypes((prev) => prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t])
  }

  // Supporter management
  const addSupporter = () => {
    setSupporters((prev) => [...prev, { name: '', relationship: 'Friend' }])
  }
  const removeSupporter = (idx: number) => {
    setSupporters((prev) => prev.filter((_, i) => i !== idx))
  }
  const updateSupporter = (idx: number, field: keyof SupporterInput, value: string) => {
    setSupporters((prev) => prev.map((s, i) => i === idx ? { ...s, [field]: value } : s))
  }

  // Toggle micro-goal checkbox
  const toggleGoalCheck = (id: number) => {
    setCheckedGoals((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  // Copy plan to clipboard
  const copyPlanToClipboard = useCallback((plan: GoalPlan) => {
    let text = `Goal Plan: ${plan?.goal_summary ?? ''}\n\n`
    text += `MICRO-GOALS:\n`
    if (Array.isArray(plan?.micro_goals)) {
      plan.micro_goals.forEach((g, i) => {
        text += `${i + 1}. ${g?.title ?? ''} - ${g?.description ?? ''} (${g?.estimated_duration ?? ''})\n`
      })
    }
    text += `\nBEHAVIORAL NUDGES:\n`
    if (Array.isArray(plan?.nudges)) {
      plan.nudges.forEach((n, i) => {
        text += `${i + 1}. ${n?.title ?? ''}: ${n?.nudge_text ?? ''}\n`
      })
    }
    text += `\nWEEKLY PLAN:\n${plan?.weekly_plan?.weekly_overview ?? ''}\n`
    if (Array.isArray(plan?.weekly_plan?.days)) {
      plan.weekly_plan.days.forEach((d) => {
        text += `${d?.day_name ?? ''}: ${d?.focus_area ?? ''} (${d?.time_allocation ?? ''})\n`
      })
    }
    text += `\nSUPPORTER PLAYBOOK:\n`
    if (Array.isArray(plan?.supporter_playbook?.supporters)) {
      plan.supporter_playbook.supporters.forEach((s) => {
        text += `${s?.name ?? ''} (${s?.relationship ?? ''}): Check in ${s?.check_in_frequency ?? ''}\n`
      })
    }
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {
      // fallback
    })
  }, [])

  // Generate plan
  const generatePlan = useCallback(async () => {
    if (!goal.trim()) return
    setLoading(true)
    setError(null)
    setPlanData(null)
    setCheckedGoals({})

    const message = `Goal: ${goal.trim()}
Timeline: ${timeline}
Current Habits: ${currentHabits.trim() || 'Not specified'}
Goal Types: ${selectedTypes.length > 0 ? selectedTypes.join(', ') : 'General'}
Supporters: ${supporters.filter((s) => s.name.trim()).map((s) => `${s.name} (${s.relationship})`).join(', ') || 'None specified'}
Personal Preferences: Generate a comprehensive plan with micro-goals, behavioral nudges, a weekly plan, and supporter recommendations.`

    try {
      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        let parsed: any = null

        // Try direct access first
        const rawResult = result?.response?.result
        if (rawResult && typeof rawResult === 'object' && !Array.isArray(rawResult)) {
          if (rawResult.goal_summary || rawResult.micro_goals) {
            parsed = rawResult
          } else if (rawResult.text && typeof rawResult.text === 'string') {
            parsed = parseLLMJson(rawResult.text)
          } else {
            parsed = parseLLMJson(rawResult)
          }
        } else if (typeof rawResult === 'string') {
          parsed = parseLLMJson(rawResult)
        }

        // Fallback: try raw_response
        if (!parsed || !parsed.goal_summary) {
          if (result.raw_response) {
            const fallback = parseLLMJson(result.raw_response)
            if (fallback && fallback.goal_summary) {
              parsed = fallback
            }
          }
        }

        // Fallback: try response.message
        if (!parsed || !parsed.goal_summary) {
          if (result?.response?.message) {
            const msgParsed = parseLLMJson(result.response.message)
            if (msgParsed && msgParsed.goal_summary) {
              parsed = msgParsed
            }
          }
        }

        if (parsed && parsed.goal_summary) {
          const finalPlan: GoalPlan = {
            goal_summary: parsed.goal_summary || '',
            micro_goals: Array.isArray(parsed.micro_goals) ? parsed.micro_goals : [],
            nudges: Array.isArray(parsed.nudges) ? parsed.nudges : [],
            weekly_plan: parsed.weekly_plan ? {
              weekly_overview: parsed.weekly_plan.weekly_overview ?? '',
              days: Array.isArray(parsed.weekly_plan.days) ? parsed.weekly_plan.days : [],
              sustainability_tips: parsed.weekly_plan.sustainability_tips ?? '',
            } : { weekly_overview: '', days: [], sustainability_tips: '' },
            supporter_playbook: parsed.supporter_playbook ? {
              supporters: Array.isArray(parsed.supporter_playbook.supporters) ? parsed.supporter_playbook.supporters : [],
              general_tips: parsed.supporter_playbook.general_tips ?? '',
            } : { supporters: [], general_tips: '' },
          }
          setPlanData(finalPlan)
          setView('results')

          // Save to history
          const entry: PlanHistoryEntry = {
            id: crypto.randomUUID(),
            goal: goal.trim(),
            plan: finalPlan,
            createdAt: new Date().toISOString(),
            supporters: supporters.filter((s) => s.name.trim()),
          }
          saveHistory([entry, ...history])
        } else {
          setError('Could not parse the agent response. The response may not contain the expected goal plan format. Please try again.')
        }
      } else {
        setError(result?.error || result?.response?.message || 'Failed to generate plan. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [goal, timeline, currentHabits, selectedTypes, supporters, history, saveHistory])

  // New plan
  const newPlan = () => {
    setView('input')
    setPlanData(null)
    setGoal('')
    setTimeline('1 month')
    setCurrentHabits('')
    setSelectedTypes([])
    setSupporters([])
    setCheckedGoals({})
    setError(null)
    setShowSample(false)
    setViewingHistoryPlan(null)
  }

  // Populate sample data
  useEffect(() => {
    if (showSample && view === 'input') {
      setGoal('Run a 5K race within 8 weeks')
      setTimeline('2 weeks')
      setCurrentHabits('I walk 15 minutes daily and do light stretching. No running experience.')
      setSelectedTypes(['fitness', 'wellness'])
      setSupporters([{ name: 'Alex', relationship: 'Friend' }])
    } else if (!showSample && view === 'input') {
      setGoal('')
      setTimeline('1 month')
      setCurrentHabits('')
      setSelectedTypes([])
      setSupporters([])
    }
  }, [showSample, view])

  // Current display plan (results or history view)
  const displayPlan = viewingHistoryPlan?.plan ?? planData
  const displayPlanForSample = showSample && view === 'results' && !planData ? SAMPLE_PLAN : displayPlan

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="min-h-screen font-sans" style={{ background: 'linear-gradient(135deg, hsl(120 25% 96%) 0%, hsl(140 30% 94%) 35%, hsl(160 25% 95%) 70%, hsl(100 20% 96%) 100%)' }}>
      {/* Top Navigation */}
      <nav className="sticky top-0 z-50 border-b border-border bg-white/70 backdrop-blur-[16px]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <FiTarget className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-semibold text-foreground tracking-tight">GroPact</span>
          </div>
          <div className="flex items-center gap-2">
            {/* Sample Data Toggle */}
            <div className="flex items-center gap-2 mr-2">
              <span className="text-xs text-muted-foreground">Sample Data</span>
              <button
                onClick={() => {
                  const next = !showSample
                  setShowSample(next)
                  if (next && view === 'results' && !planData) {
                    // show sample results
                  }
                }}
                className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${showSample ? 'bg-primary' : 'bg-muted'}`}
              >
                <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${showSample ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
            <button
              onClick={newPlan}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors"
            >
              <FiPlus className="w-3.5 h-3.5" />
              New Plan
            </button>
            <button
              onClick={() => {
                setView('history')
                setViewingHistoryPlan(null)
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-border bg-white/50 text-foreground hover:bg-white/80 transition-colors"
            >
              <FiBookOpen className="w-3.5 h-3.5" />
              History
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* ================================================== */}
        {/* SCREEN 1: GOAL INPUT */}
        {/* ================================================== */}
        {view === 'input' && (
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-foreground mb-2">Set Your Goal</h1>
              <p className="text-muted-foreground">Describe your ambition and we will architect a personalized plan with micro-goals, behavioral nudges, a weekly schedule, and supporter recommendations.</p>
            </div>

            <GlassCard className="p-8">
              <div className="space-y-6">
                {/* Goal Input */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    What is your big goal? <span className="text-destructive">*</span>
                  </label>
                  <textarea
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    placeholder="What's your big goal?"
                    rows={3}
                    className="w-full rounded-xl border border-border bg-white/60 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all resize-none"
                  />
                </div>

                {/* Timeline */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    <FiClock className="w-3.5 h-3.5 inline mr-1" />Timeline
                  </label>
                  <select
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    className="w-full rounded-xl border border-border bg-white/60 px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all appearance-none cursor-pointer"
                  >
                    {TIMELINES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                {/* Current Habits */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Current Habits (optional)
                  </label>
                  <textarea
                    value={currentHabits}
                    onChange={(e) => setCurrentHabits(e.target.value)}
                    placeholder="Describe your current habits or starting point..."
                    rows={2}
                    className="w-full rounded-xl border border-border bg-white/60 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all resize-none"
                  />
                </div>

                {/* Goal Types */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Goal Type
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {GOAL_TYPES.map((t) => (
                      <button
                        key={t}
                        onClick={() => toggleType(t)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 capitalize ${selectedTypes.includes(t) ? 'bg-primary text-white border-primary shadow-sm' : 'bg-white/60 text-muted-foreground border-border hover:border-primary/40'}`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Supporters */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    <FiUsers className="w-3.5 h-3.5 inline mr-1" />Supporters (optional)
                  </label>
                  <div className="space-y-2">
                    {supporters.map((s, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={s.name}
                          onChange={(e) => updateSupporter(idx, 'name', e.target.value)}
                          placeholder="Name"
                          className="flex-1 rounded-xl border border-border bg-white/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                        />
                        <select
                          value={s.relationship}
                          onChange={(e) => updateSupporter(idx, 'relationship', e.target.value)}
                          className="rounded-xl border border-border bg-white/60 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all appearance-none cursor-pointer"
                        >
                          {RELATIONSHIPS.map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => removeSupporter(idx)}
                          className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={addSupporter}
                    className="mt-2 flex items-center gap-1.5 text-sm text-primary font-medium hover:text-primary/80 transition-colors"
                  >
                    <FiPlus className="w-3.5 h-3.5" />
                    Add Supporter
                  </button>
                </div>

                {/* Error */}
                {error && (
                  <div className="rounded-xl bg-destructive/10 border border-destructive/20 p-3 flex items-start gap-2">
                    <FiX className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm text-destructive">{error}</p>
                      <button onClick={generatePlan} className="mt-1 text-xs text-destructive underline hover:no-underline">Try again</button>
                    </div>
                  </div>
                )}

                {/* CTA */}
                <button
                  onClick={generatePlan}
                  disabled={loading || !goal.trim()}
                  className="w-full py-3 rounded-xl bg-primary text-white font-semibold text-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
                >
                  {loading ? (
                    <>
                      <FiLoader className="w-4 h-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <FiTrendingUp className="w-4 h-4" />
                      Generate My Plan
                    </>
                  )}
                </button>
              </div>
            </GlassCard>

            {loading && <LoadingOverlay messageIndex={loadingMsgIdx} />}

            <AgentInfoFooter isActive={loading} />
          </div>
        )}

        {/* ================================================== */}
        {/* SCREEN 2: RESULTS */}
        {/* ================================================== */}
        {view === 'results' && (
          <div>
            {loading ? (
              <LoadingOverlay messageIndex={loadingMsgIdx} />
            ) : displayPlanForSample ? (
              <>
                {/* Top bar */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={newPlan}
                      className="p-2 rounded-lg border border-border bg-white/50 text-muted-foreground hover:text-foreground hover:bg-white/80 transition-colors flex-shrink-0"
                    >
                      <FiArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold text-foreground truncate">{displayPlanForSample?.goal_summary ?? 'Your Plan'}</h2>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => {
                        setView('input')
                        setPlanData(null)
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-border bg-white/50 text-foreground hover:bg-white/80 transition-colors"
                    >
                      <FiRefreshCw className="w-3.5 h-3.5" />
                      Regenerate
                    </button>
                    <button
                      onClick={() => displayPlanForSample && copyPlanToClipboard(displayPlanForSample)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-border bg-white/50 text-foreground hover:bg-white/80 transition-colors"
                    >
                      {copied ? <FiCheck className="w-3.5 h-3.5 text-green-600" /> : <FiCopy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied!' : 'Copy Plan'}
                    </button>
                  </div>
                </div>

                {/* Error */}
                {error && (
                  <div className="rounded-xl bg-destructive/10 border border-destructive/20 p-3 flex items-start gap-2 mb-6">
                    <FiX className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm text-destructive">{error}</p>
                      <button onClick={generatePlan} className="mt-1 text-xs text-destructive underline hover:no-underline">Try again</button>
                    </div>
                  </div>
                )}

                {/* 2x2 Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <MicroGoalsPanel
                    goals={displayPlanForSample?.micro_goals ?? []}
                    checked={checkedGoals}
                    onToggle={toggleGoalCheck}
                  />
                  <NudgesPanel nudges={displayPlanForSample?.nudges ?? []} />
                  <WeeklyPlanPanel plan={displayPlanForSample?.weekly_plan ?? null} />
                  <SupporterPanel playbook={displayPlanForSample?.supporter_playbook ?? null} />
                </div>

                <AgentInfoFooter isActive={loading} />
              </>
            ) : (
              <div className="text-center py-20">
                <FiTarget className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No plan data available. Try generating a new plan.</p>
                <button onClick={newPlan} className="mt-4 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors">
                  New Plan
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================================================== */}
        {/* SCREEN 3: HISTORY */}
        {/* ================================================== */}
        {view === 'history' && (
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-3 mb-6">
              <button onClick={newPlan} className="p-2 rounded-lg border border-border bg-white/50 text-muted-foreground hover:text-foreground hover:bg-white/80 transition-colors">
                <FiArrowLeft className="w-4 h-4" />
              </button>
              <h2 className="text-xl font-semibold text-foreground">Plan History</h2>
            </div>

            {viewingHistoryPlan ? (
              /* Viewing a specific history plan */
              <div>
                <button
                  onClick={() => setViewingHistoryPlan(null)}
                  className="flex items-center gap-1.5 text-sm text-primary font-medium mb-4 hover:text-primary/80 transition-colors"
                >
                  <FiArrowLeft className="w-3.5 h-3.5" />
                  Back to History
                </button>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{viewingHistoryPlan?.goal ?? ''}</h3>
                    <p className="text-xs text-muted-foreground">
                      Generated {viewingHistoryPlan?.createdAt ? new Date(viewingHistoryPlan.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => viewingHistoryPlan?.plan && copyPlanToClipboard(viewingHistoryPlan.plan)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-border bg-white/50 text-foreground hover:bg-white/80 transition-colors"
                  >
                    {copied ? <FiCheck className="w-3.5 h-3.5 text-green-600" /> : <FiCopy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <MicroGoalsPanel goals={viewingHistoryPlan?.plan?.micro_goals ?? []} checked={checkedGoals} onToggle={toggleGoalCheck} />
                  <NudgesPanel nudges={viewingHistoryPlan?.plan?.nudges ?? []} />
                  <WeeklyPlanPanel plan={viewingHistoryPlan?.plan?.weekly_plan ?? null} />
                  <SupporterPanel playbook={viewingHistoryPlan?.plan?.supporter_playbook ?? null} />
                </div>
              </div>
            ) : history.length > 0 ? (
              <div className="space-y-3">
                {history.map((entry) => (
                  <GlassCard key={entry?.id ?? Math.random()} className="p-5 hover:shadow-lg transition-shadow duration-200">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold text-foreground mb-1 truncate">{entry?.goal ?? 'Untitled Plan'}</h3>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <FiCalendar className="w-3 h-3" />
                            {entry?.createdAt ? new Date(entry.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}
                          </span>
                          <span className="flex items-center gap-1">
                            <FiTarget className="w-3 h-3" />
                            {Array.isArray(entry?.plan?.micro_goals) ? entry.plan.micro_goals.length : 0} micro-goals
                          </span>
                          <span className="flex items-center gap-1">
                            <FiZap className="w-3 h-3" />
                            {Array.isArray(entry?.plan?.nudges) ? entry.plan.nudges.length : 0} nudges
                          </span>
                        </div>
                        {entry?.plan?.goal_summary && (
                          <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{entry.plan.goal_summary}</p>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          setViewingHistoryPlan(entry)
                          setCheckedGoals({})
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors flex-shrink-0"
                      >
                        <FiBookOpen className="w-3 h-3" />
                        View Plan
                      </button>
                    </div>
                  </GlassCard>
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                  <FiAward className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-1">No plans yet</h3>
                <p className="text-sm text-muted-foreground mb-6">Set your first goal to get started!</p>
                <button onClick={newPlan} className="px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20">
                  <FiPlus className="w-3.5 h-3.5 inline mr-1.5" />
                  Create Your First Plan
                </button>
              </div>
            )}

            <AgentInfoFooter isActive={false} />
          </div>
        )}
      </main>
    </div>
  )
}
