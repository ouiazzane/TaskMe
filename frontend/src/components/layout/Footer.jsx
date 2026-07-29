const Footer = () => {
  return (
    <footer className="mt-auto py-6 border-t border-slate-200/60">
      <div className="flex flex-col md:flex-row justify-center items-center gap-4 text-xs text-slate-400">
        <p>© {new Date().getFullYear()} TaskMe Enterprise. Tous droits réservés.</p>
      </div>
    </footer>
  );
};

export default Footer;
