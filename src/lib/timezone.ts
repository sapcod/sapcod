// Smart Timezone & 5-Slot/Day Engine for SapCod Appointments

export interface AppointmentSlotDefinition {
  slotIndex: number;
  istLabel: string;
  startHourIST: number;
  startMinuteIST: number;
  endHourIST: number;
  endMinuteIST: number;
}

export const IST_SLOTS: AppointmentSlotDefinition[] = [
  {
    slotIndex: 1,
    istLabel: '10:00 AM - 11:00 AM IST',
    startHourIST: 10,
    startMinuteIST: 0,
    endHourIST: 11,
    endMinuteIST: 0,
  },
  {
    slotIndex: 2,
    istLabel: '12:00 PM - 01:00 PM IST',
    startHourIST: 12,
    startMinuteIST: 0,
    endHourIST: 13,
    endMinuteIST: 0,
  },
  {
    slotIndex: 3,
    istLabel: '02:30 PM - 03:30 PM IST',
    startHourIST: 14,
    startMinuteIST: 30,
    endHourIST: 15,
    endMinuteIST: 30,
  },
  {
    slotIndex: 4,
    istLabel: '04:30 PM - 05:30 PM IST',
    startHourIST: 16,
    startMinuteIST: 30,
    endHourIST: 17,
    endMinuteIST: 30,
  },
  {
    slotIndex: 5,
    istLabel: '06:30 PM - 07:30 PM IST',
    startHourIST: 18,
    startMinuteIST: 30,
    endHourIST: 19,
    endMinuteIST: 30,
  },
];

export const POPULAR_TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'India (IST - UTC+05:30)' },
  { value: 'Asia/Dubai', label: 'Dubai / UAE (GST - UTC+04:00)' },
  { value: 'Europe/London', label: 'London / UK (GMT/BST - UTC+00:00)' },
  { value: 'Europe/Berlin', label: 'Berlin / Paris (CET - UTC+01:00)' },
  { value: 'America/New_York', label: 'New York (EST/EDT - UTC-05:00)' },
  { value: 'America/Chicago', label: 'Chicago (CST/CDT - UTC-06:00)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles / SF (PST/PDT - UTC-08:00)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT - UTC+08:00)' },
  { value: 'Asia/Tokyo', label: 'Tokyo / Japan (JST - UTC+09:00)' },
  { value: 'Australia/Sydney', label: 'Sydney / Melbourne (AEST - UTC+10:00)' },
  { value: 'America/Toronto', label: 'Toronto / Canada (EST - UTC-05:00)' },
];

/**
 * Convert an IST slot on a given date (YYYY-MM-DD) into the client's local timezone
 */
export function convertSlotToClientTime(
  dateStr: string,
  slotIndex: number,
  clientTimezone: string = 'Asia/Kolkata'
): { clientDisplay: string; istDisplay: string; startIso: string } {
  const slot = IST_SLOTS.find((s) => s.slotIndex === slotIndex) || IST_SLOTS[0];

  // Parse date components
  const [year, month, day] = dateStr.split('-').map(Number);

  // IST is UTC + 5 hours 30 mins
  // Create Date object in UTC corresponding to the IST time
  // UTC hour = startHourIST - 5, UTC minute = startMinuteIST - 30
  let utcMinutes = slot.startMinuteIST - 30;
  let utcHours = slot.startHourIST - 5;
  if (utcMinutes < 0) {
    utcMinutes += 60;
    utcHours -= 1;
  }

  const startDateUtc = new Date(Date.UTC(year, month - 1, day, utcHours, utcMinutes, 0));

  // Format in client's timezone
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: clientTimezone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZoneName: 'short',
    });

    const startClient = formatter.format(startDateUtc);

    // End time (+60 mins)
    const endDateUtc = new Date(startDateUtc.getTime() + 60 * 60 * 1000);
    const endClient = formatter.format(endDateUtc);

    return {
      clientDisplay: `${startClient} - ${endClient}`,
      istDisplay: slot.istLabel,
      startIso: startDateUtc.toISOString(),
    };
  } catch {
    return {
      clientDisplay: slot.istLabel,
      istDisplay: slot.istLabel,
      startIso: startDateUtc.toISOString(),
    };
  }
}
