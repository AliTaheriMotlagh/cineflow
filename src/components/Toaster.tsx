import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { useToast } from '@/store/toast';

export function Toaster() {
  const { toasts, dismiss } = useToast();
  return (
    <div className="fixed top-4 inset-x-0 z-[80] flex flex-col items-center gap-2 pointer-events-none no-print" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.button
            key={t.id}
            layout
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            onClick={() => dismiss(t.id)}
            role="status"
            className="pointer-events-auto flex items-center gap-2 rounded-full border border-line bg-ink-3/90 backdrop-blur-xl px-4 py-2 text-sm shadow-2xl"
          >
            {t.tone === 'success' ? <CheckCircle2 size={16} className="text-mint" /> : t.tone === 'error' ? <XCircle size={16} className="text-ember" /> : <Info size={16} className="text-sky" />}
            {t.text}
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}
