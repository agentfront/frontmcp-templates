export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export type Day = (typeof DAYS)[number];

export const TIMES = ['08:00', '11:00', '14:00', '17:00'] as const;

/** Which apartment has the laundry room, by day and time. */
const plan: Partial<Record<Day, Partial<Record<string, number>>>> = {
  Monday: { '08:00': 3, '14:00': 2 },
  Tuesday: { '11:00': 5 },
  Thursday: { '08:00': 4, '17:00': 1 },
  Friday: { '11:00': 2, '14:00': 4 },
  Saturday: { '08:00': 5, '11:00': 3, '14:00': 1 },
};

/** The day as one person may see it: their own times by name, and the others only as taken. */
export const laundryDay = (day: Day, apartment: number) =>
  TIMES.map((time) => {
    const taken = plan[day]?.[time];
    return { time, state: taken === undefined ? ('free' as const) : taken === apartment ? ('yours' as const) : ('taken' as const) };
  });
