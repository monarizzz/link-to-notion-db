import Play from "@public/play.svg";

type Props = {
  onClick: () => void;
};

const PlayBtn = ({ onClick }: Props) => {
  return (
    <button
      type="button"
      className="rounded-3xl bg-accent-lime p-3 shadow-[0_0_12px_rgba(194,239,83,0.2)]"
      onClick={onClick}
    >
      <Play className="h-4 w-4 text-[#3A3A3A]" alt="play" />
    </button>
  );
};

export default PlayBtn;
