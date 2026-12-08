import Check from "@public/check.svg";

type Props = {
  onClick: () => void;
};

const StopBtn = ({ onClick }: Props) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-3xl bg-doing p-[3.5px] shadow-[0_0_12px_rgba(53,127,246,0.2)]"
    >
      <Check className="size-8 text-[#0B0B0E]" alt="check" />
    </button>
  );
};

export default StopBtn;
