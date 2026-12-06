import React, {useState} from 'react';
import {Check, CheckCircle2, Clock, GitCommitHorizontal, UserCheck, X} from 'lucide-react';
import {NUCLEUS_TIMELINE_STAGES, TimelineStage} from '../data/timelineStages';
import {NucleusProfile} from '../types/research';
import {toPersianDigits} from '../utils/dateAndFormat';

interface NucleusTimelineModalProps {
  nucleus: NucleusProfile;
  stages?: TimelineStage[];
  onClose: () => void;
  onSetCurrentStage: (stageId: string) => void;
}

export const NucleusTimelineModal: React.FC<NucleusTimelineModalProps> = ({
  nucleus,
  stages = NUCLEUS_TIMELINE_STAGES,
  onClose,
  onSetCurrentStage,
}) => {
  const currentIndex = Math.max(
    0,
    stages.findIndex((s) => s.id === nucleus.currentStageId),
  );
  const [inspectedStageId, setInspectedStageId] = useState<string>(
    stages[currentIndex]?.id ?? stages[0].id,
  );

  const inspectedStage =
    stages.find((s) => s.id === inspectedStageId) ?? stages[currentIndex];
  const isInspectedCurrent = inspectedStage.id === nucleus.currentStageId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <GitCommitHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                سیر کلی چرخه فعالیت هسته علمی
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {nucleus.name} · مرحله فعلی:{' '}
                <strong className="text-emerald-700">
                  {stages[currentIndex]?.title}
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Visual Step-by-Step Timeline */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Horizontal Stepper on Desktop / Vertical on Mobile */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
              {stages.map((stage, idx) => {
                const isCompleted = idx < currentIndex;
                const isCurrent = stage.id === nucleus.currentStageId;
                const isSelected = stage.id === inspectedStage.id;

                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setInspectedStageId(stage.id)}
                    className={`relative flex flex-col items-start rounded-xl border p-3.5 text-right transition cursor-pointer ${
                      isCurrent
                        ? 'border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-200'
                        : isSelected
                          ? 'border-slate-400 bg-white shadow-xs'
                          : isCompleted
                            ? 'border-slate-200 bg-white/90 hover:border-slate-300'
                            : 'border-slate-200 bg-white/60 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
                          isCurrent
                            ? 'bg-emerald-600 text-white'
                            : isCompleted
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          toPersianDigits(stage.order)
                        )}
                      </span>

                      {isCurrent && (
                        <span className="text-[11px] font-bold text-emerald-700">
                          مرحله فعلی
                        </span>
                      )}
                      {isCompleted && (
                        <span className="text-[11px] font-medium text-slate-500">
                          تکمیل‌شده
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 text-xs font-bold text-slate-900 leading-snug">
                      {stage.shortTitle}
                    </h3>
                    <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">
                      {stage.title}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Modular Stage Detail Panel */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-indigo-700">
                    گام {toPersianDigits(inspectedStage.order)} از{' '}
                    {toPersianDigits(stages.length)}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    مدت زمان تقریبی: {inspectedStage.estimatedDuration}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5" />
                    مسئول: {inspectedStage.responsibleRole}
                  </span>
                </div>
                <h3 className="mt-1.5 text-base font-bold text-slate-900">
                  {inspectedStage.title}
                </h3>
              </div>

              {!isInspectedCurrent ? (
                <button
                  type="button"
                  onClick={() => onSetCurrentStage(inspectedStage.id)}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>تعیین به عنوان مرحله فعلی هسته</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  هسته اکنون در این مرحله قرار دارد
                </span>
              )}
            </div>

            <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
              {inspectedStage.description}
            </p>

            <div>
              <h4 className="text-xs font-bold text-slate-800 mb-2">
                خروجی‌ها و مدارک مورد انتظار در این گام:
              </h4>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {inspectedStage.deliverables.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-700"
                  >
                    <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
