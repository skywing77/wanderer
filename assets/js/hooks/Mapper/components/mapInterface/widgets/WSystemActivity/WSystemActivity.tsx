import { useEffect, useState } from 'react';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { Widget } from '@/hooks/Mapper/components/mapInterface/components';
import { OutCommand } from '@/hooks/Mapper/types/mapHandlers';
import { getActivityGraphBars, parseSystemActivityResponse, SystemActivity } from './activityGraph';
import styles from './WSystemActivity.module.scss';

const chart = { width: 320, height: 150, left: 32, top: 12, bottom: 30 };

const SystemActivityContent = () => {
  const {
    data: { selectedSystems },
    outCommand,
  } = useMapRootState();
  const [systemId] = selectedSystems || [];
  const [activity, setActivity] = useState<SystemActivity | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!systemId) {
      setActivity(null);
      setError(null);
      return () => {
        cancelled = true;
      };
    }

    const loadActivity = async () => {
      setIsLoading(true);
      setActivity(null);
      setError(null);

      try {
        const response = await outCommand({
          type: OutCommand.getSystemActivity,
          data: { system_id: systemId },
        });
        const nextActivity = parseSystemActivityResponse(response);

        if (!cancelled) {
          if (nextActivity) {
            setActivity(nextActivity);
          } else {
            setError('Unable to load system activity');
          }
        }
      } catch {
        if (!cancelled) setError('Unable to load system activity');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadActivity();

    return () => {
      cancelled = true;
    };
  }, [outCommand, systemId]);

  if (!systemId) return <div className={styles.empty}>Select a system to view activity</div>;
  if (isLoading && !activity) return <div className={styles.empty}>Loading activity...</div>;
  if (error) return <div className={styles.error}>{error}</div>;
  if (!activity) return null;

  const bars = getActivityGraphBars(activity, chart);
  const hasActivity = bars.some(bar => bar.value > 0);
  const maxValue = Math.max(...bars.map(bar => bar.value), 1);

  return (
    <div className={styles.content}>
      <div className={styles.subtitle}>Last 1h CCP ESI snapshot</div>
      {!hasActivity ? (
        <div className={styles.empty}>No jumps or kills recorded in the last hour</div>
      ) : (
        <svg viewBox={`0 0 ${chart.width} ${chart.height}`} role="img" aria-label="System activity in the last hour">
          <line
            x1={chart.left}
            y1={chart.top}
            x2={chart.left}
            y2={chart.height - chart.bottom}
            className={styles.axis}
          />
          <line
            x1={chart.left}
            y1={chart.height - chart.bottom}
            x2={chart.width}
            y2={chart.height - chart.bottom}
            className={styles.axis}
          />
          <text x={chart.left - 4} y={chart.top + 4} textAnchor="end" className={styles.tick}>
            {maxValue}
          </text>
          <text x={chart.left - 4} y={chart.height - chart.bottom + 4} textAnchor="end" className={styles.tick}>
            0
          </text>
          {bars.map(bar => (
            <g key={bar.key}>
              <rect className={styles.bar} x={bar.x} y={bar.y} width={bar.width} height={bar.height} rx="2">
                <title>{`${bar.label}: ${bar.value}`}</title>
              </rect>
              <text x={bar.x + bar.width / 2} y={chart.height - 10} textAnchor="middle" className={styles.label}>
                {bar.label}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
};

export const WSystemActivity = () => (
  <Widget label={<span data-widget-title>Activity</span>}>
    <SystemActivityContent />
  </Widget>
);
