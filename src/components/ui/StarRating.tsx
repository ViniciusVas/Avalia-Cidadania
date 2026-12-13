interface StarRatingProps {
  value: number;
  onChange?: (val: number) => void;
  readonly?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const sizes = { sm: 'text-xl', md: 'text-3xl', lg: 'text-5xl' };

export function StarRating({ value, onChange, readonly = false, size = 'md' }: StarRatingProps) {
  return (
    <div className="flex gap-1" role={readonly ? undefined : 'group'} aria-label="Avaliação por estrelas">
      {[1, 2, 3, 4, 5].map(star => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(star)}
          className={`${sizes[size]} transition-transform duration-100 ${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110 active:scale-95'} focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] rounded`}
          aria-label={`${star} estrela${star > 1 ? 's' : ''}`}
        >
          <span className={value >= star ? 'text-amber-400' : 'text-gray-200'}>★</span>
        </button>
      ))}
    </div>
  );
}
