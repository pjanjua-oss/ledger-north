import type { ReactNode } from 'react';

export function HubCard({
  title,
  description,
  onClick,
  badge,
}: {
  title: string;
  description: string;
  onClick: () => void;
  badge?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-start rounded-lg border border-gray-200 bg-white p-4 text-left shadow-sm transition-shadow hover:border-brand-300 hover:shadow-md"
    >
      <div className="flex w-full items-center justify-between">
        <span className="font-semibold text-gray-900">{title}</span>
        {badge}
      </div>
      <p className="mt-1 text-sm text-gray-500">{description}</p>
    </button>
  );
}
