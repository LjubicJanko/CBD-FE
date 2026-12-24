import { useMemo } from 'react';
import { orderPriorityArray, orderStatusArray } from '../types/Order';
import { Q_PARAM } from '../util/constants';

const FILTER_QUERY_KEYS: string[] = [
    ...orderStatusArray,
    ...orderPriorityArray,
    Q_PARAM.EXECUTION_STATUS,
    Q_PARAM.EXCLUDE_PAUSED,
    Q_PARAM.DEADLINE,
    Q_PARAM.SEARCH_TERM,
    Q_PARAM.SORT_CRITERIA,
    Q_PARAM.SORT,
];

export const useStableOrderFilterParams = (
    queryParams: Record<string, string>
) => {
    const filterParamsKey = useMemo(
        () =>
            JSON.stringify(
                Object.entries(queryParams)
                    .filter(([key]) => FILTER_QUERY_KEYS.includes(key))
                    .sort(([a], [b]) => a.localeCompare(b))
            ),
        [queryParams]
    );
    return useMemo<Record<string, string>>(
        () => Object.fromEntries(JSON.parse(filterParamsKey)),
        [filterParamsKey]
    );
};
