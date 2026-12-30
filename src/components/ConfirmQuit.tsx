import { GameButton } from './ui';

export function ConfirmQuit({ message, onStay, onQuit }: { message: string; onStay: () => void; onQuit: () => void }) {
  return (
    <div className="absolute inset-0 z-[70] bg-black/75 flex items-center justify-center" onClick={onStay}>
      <div role="alertdialog" aria-label="Quit game?" className="pop-in w-[380px] p-5 text-center space-y-3 rounded-2xl bg-[#3A0A14] border-[3px] border-[#FFD426]" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-display font-extrabold italic text-2xl game-title">ARE YOU SURE?</h2>
        <p className="text-base font-bold">Do you want to quit this game?</p>
        <p className="text-xs text-[#FDE3B5]">{message}</p>
        <div className="grid grid-cols-2 gap-3 pt-1">
          <GameButton tone="green" className="h-12 italic" onClick={onStay}>KEEP PLAYING</GameButton>
          <GameButton tone="dark" className="h-12 italic" onClick={onQuit}>YES, QUIT</GameButton>
        </div>
      </div>
    </div>
  );
}
