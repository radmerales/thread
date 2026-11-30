import { useId, useState, type FormEvent } from "react";
import type { NoteNode } from "../graph/types";
import { PlusIcon } from "./icons";

interface Props {
  label: string;
  placeholder: string;
  options: NoteNode[];
  onSubmit: (title: string) => void;
}

/** Inline title composer with native suggestions. Typing a new title creates a stub. */
export function TitlePicker({ label, placeholder, options, onSubmit }: Props) {
  const listId = useId();
  const [value, setValue] = useState("");

  const commit = () => {
    const title = value.trim();
    if (!title) return;
    onSubmit(title);
    setValue("");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    commit();
  };

  return (
    <form className="picker" onSubmit={submit}>
      <input
        list={listId}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit();
          }
        }}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
      />
      <datalist id={listId}>
        {options.map((note) => (
          <option key={note.id} value={note.title} />
        ))}
      </datalist>
      <button type="submit" className="icon-btn icon-btn--accent" title={label} aria-label={label}>
        <PlusIcon />
      </button>
    </form>
  );
}
