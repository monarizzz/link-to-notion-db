import { ChevronDownIcon, Loader2Icon, PlusIcon } from "lucide-react";
import { useId, useState } from "react";

import type { Label } from "@/infra/client";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/libs/shadcn/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/libs/shadcn/ui/popover";
import { cn } from "@/libs/shadcn/utils";

type Props = {
  /** ラベルを選ぶボタンの id。label タグの htmlFor でつなぐのに使う */
  id?: string;
  labels: Label[];
  value: string | undefined;
  placeholder: string;
  selectLabel: string;
  onSelect: (id: string) => void;
  /** 入力した名前に一致するラベルが無いときに、その名前で呼ぶ */
  onCreate: (name: string) => void;
  isCreating?: boolean;
  errorMessage?: string;
};

const LabelCombobox = ({
  id,
  labels,
  value,
  placeholder,
  selectLabel,
  onSelect,
  onCreate,
  isCreating = false,
  errorMessage,
}: Props) => {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = labels.find((label) => label.id === value);
  const trimmed = query.trim();
  const canCreate =
    trimmed !== "" && !labels.some((label) => label.name === trimmed);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <div className="flex flex-col gap-1">
      <Popover
        open={open}
        onOpenChange={(next) => (next ? setOpen(true) : close())}
      >
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-busy={isCreating}
            aria-invalid={errorMessage ? true : undefined}
            disabled={isCreating}
            className={cn(
              "flex h-9 w-full items-center justify-between gap-2 rounded-md bg-[#252525] px-2.5 text-xs whitespace-nowrap text-foreground outline-none focus-visible:ring-[1px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-[1px] aria-invalid:ring-destructive",
              !selected && "text-muted-foreground",
            )}
          >
            <span className="line-clamp-1">
              {selected?.name ?? placeholder}
            </span>
            {isCreating ? (
              <Loader2Icon className="size-4 shrink-0 animate-spin opacity-50" />
            ) : (
              <ChevronDownIcon className="size-4 shrink-0 opacity-50" />
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent
          id={listId}
          align="start"
          className="w-(--radix-popover-trigger-width) bg-[#252525] p-0 text-xs text-foreground"
        >
          <Command>
            <CommandInput
              value={query}
              onValueChange={setQuery}
              placeholder="検索・追加"
              className="text-xs"
            />
            <CommandList>
              {!canCreate && (
                <CommandEmpty className="py-4 text-center text-xs text-muted-foreground">
                  ラベルがありません
                </CommandEmpty>
              )}
              {labels.length > 0 && (
                <CommandGroup heading={selectLabel}>
                  {labels.map((label) => (
                    <CommandItem
                      key={label.id}
                      value={label.name}
                      className="text-xs"
                      onSelect={() => {
                        onSelect(label.id);
                        close();
                      }}
                    >
                      <span
                        aria-hidden
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: label.color }}
                      />
                      {label.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {canCreate && (
                <CommandGroup forceMount>
                  <CommandItem
                    forceMount
                    value={`__create__${trimmed}`}
                    className="text-xs"
                    onSelect={() => {
                      onCreate(trimmed);
                      close();
                    }}
                  >
                    <PlusIcon />「{trimmed}」を追加
                  </CommandItem>
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {errorMessage && (
        <p role="alert" className="text-[11px] text-destructive">
          {errorMessage}
        </p>
      )}
    </div>
  );
};

export default LabelCombobox;
