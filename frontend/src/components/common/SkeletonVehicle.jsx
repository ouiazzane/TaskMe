const SkeletonVehicle = () => (
  <div className="glass-panel p-6 rounded-3xl border border-white/60 animate-pulse h-[220px] space-y-4">
    <div className="flex items-start gap-4">
      <div className="w-14 h-14 bg-slate-200 rounded-2xl"></div>
      <div className="flex-1 space-y-2">
        <div className="h-5 w-32 bg-slate-200 rounded"></div>
        <div className="h-4 w-20 bg-slate-100 rounded"></div>
      </div>
    </div>
    <div className="mt-6 flex justify-between pt-4 border-t border-slate-100">
      <div className="h-4 w-16 bg-slate-100 rounded"></div>
      <div className="h-6 w-24 bg-slate-200 rounded-full"></div>
    </div>
  </div>
);

export default SkeletonVehicle;
