// @/components/SuggestionList.tsx

interface Props {
    items: string[];
    onSelect: (value: string) => void;
}

export default function SuggestionList({ items, onSelect }: Props) {
    return (
        <ul className="absolute z-10 max-h-40 w-full overflow-auto rounded-xl border-2 border-gray-300 bg-white text-sm shadow-lg dark:border-zinc-600 dark:bg-zinc-800">
            {items.map((nama, i) => (
                <li
                    key={`suggestion-${i}`}
                    className="cursor-pointer px-4 py-2 text-sky-950 transition hover:bg-emerald-800 hover:text-white dark:text-gray-100 dark:hover:bg-emerald-700 dark:hover:text-white"
                    onClick={() => onSelect(nama)}
                >
                    {nama}
                </li>
            ))}
        </ul>
    );
}
