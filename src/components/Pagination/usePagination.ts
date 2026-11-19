export interface PaginationProps {
    page: number;
    pageCount: number;
    total: number;
    first: number;
    last: number;
    itemLabel: string;
    ariaLabel: string;
    busy?: boolean;
    previousLabel?: string;
    nextLabel?: string;
    onPageChange: (page: number) => void;
}

export function usePagination({
    page,
    pageCount,
    busy,
    onPageChange
}: PaginationProps) {
    const count = Math.max(1, pageCount);
    const start = Math.max(2, Math.min(page - 1, count - 3));
    const visible =
        count <= 7
            ? Array.from({ length: count }, (_, index) => index + 1)
            : [
                  1,
                  ...Array.from({ length: 3 }, (_, index) => start + index),
                  count
              ];
    const pages: (number | string)[] = [];
    visible.forEach((value, index) => {
        const previous = visible[index - 1];
        if (previous && value - previous === 2) pages.push(previous + 1);
        else if (previous && value - previous > 2) pages.push(`gap-${value}`);
        pages.push(value);
    });
    const changePage = (value: number) => {
        if (!busy && value >= 1 && value <= count && value !== page)
            onPageChange(value);
    };
    return { pages, count, changePage };
}
