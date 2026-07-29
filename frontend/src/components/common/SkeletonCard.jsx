// src/components/common/SkeletonCard.jsx
const SkeletonCard = () => (
  <div className="glass-panel p-6 rounded-3xl border border-white/60 animate-pulse space-y-4 h-[350px]">
    <div className="flex justify-between">
      <div className="h-6 w-24 bg-slate-200 rounded-full"></div>
      <div className="h-4 w-12 bg-slate-100 rounded"></div>
    </div>
    <div className="h-8 w-3/4 bg-slate-200 rounded-xl"></div>
    <div className="space-y-3 pt-4">
      <div className="h-4 w-1/2 bg-slate-100 rounded"></div>
      <div className="h-4 w-2/3 bg-slate-100 rounded"></div>
      <div className="h-4 w-1/3 bg-slate-100 rounded"></div>
    </div>
    <div className="mt-6 h-20 bg-slate-50 rounded-2xl border border-slate-100"></div>
    <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
      <div className="h-10 w-10 bg-slate-200 rounded-full"></div>
      <div className="h-4 w-16 bg-slate-200 rounded"></div>
    </div>
  </div>
);

export default SkeletonCard;
