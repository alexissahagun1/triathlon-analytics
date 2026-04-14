import type { Activity, Sample, Lap, Sport } from '../types';

interface GCJsonRide {
  RIDE: {
    STARTTIME: string;
    RECINTSECS: number;
    DEVICETYPE?: string;
    TAGS: Record<string, string>;
    INTERVALS: Array<{
      NAME: string;
      START: number;
      STOP: number;
      COLOR: string;
      PTEST: string;
    }>;
    SAMPLES: Array<Record<string, number>>;
  };
}

function parseSport(tag: string | undefined): Sport {
  if (!tag) return 'other';
  const lower = tag.trim().toLowerCase();
  if (lower === 'bike' || lower === 'cycling') return 'bike';
  if (lower === 'run' || lower === 'running') return 'run';
  if (lower === 'swim' || lower === 'swimming') return 'swim';
  if (lower === 'multisport' || lower === 'triathlon') return 'multisport';
  return 'other';
}

function parseDate(s: string): Date {
  // GC format: "2026/04/11 13:54:48 UTC "
  const cleaned = s.trim().replace(/\s+UTC\s*$/, '');
  const [datePart, timePart] = cleaned.split(' ');
  const [y, m, d] = datePart.split('/').map(Number);
  const [h, min, sec] = timePart.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, h, min, sec));
}

export function parseGCJson(data: GCJsonRide): Activity {
  const ride = data.RIDE;
  const tags = ride.TAGS;

  const samples: Sample[] = ride.SAMPLES.map((s) => ({
    secs: s.SECS ?? 0,
    km: s.KM ?? 0,
    watts: s.WATTS ?? 0,
    hr: s.HR ?? 0,
    cad: s.CAD ?? 0,
    kph: s.KPH ?? 0,
    alt: s.ALT ?? 0,
    lat: s.LAT ?? 0,
    lon: s.LON ?? 0,
    slope: s.SLOPE ?? 0,
    temp: s.TEMP ?? 0,
    // Cycling dynamics
    ...(s.LRBALANCE !== undefined && { lrBalance: s.LRBALANCE }),
    ...(s.LPS !== undefined && { leftPedalSmoothness: s.LPS }),
    ...(s.RPS !== undefined && { rightPedalSmoothness: s.RPS }),
  }));

  const laps: Lap[] = ride.INTERVALS.map((i) => ({
    name: i.NAME.trim(),
    startSecs: Math.max(0, i.START),
    stopSecs: i.STOP,
  }));

  return {
    startTime: parseDate(ride.STARTTIME),
    sport: parseSport(tags.Sport),
    athlete: tags.Athlete?.trim() ?? 'Unknown',
    weightKg: parseFloat(tags.Weight?.trim()) || 70,
    samples,
    laps,
    deviceName: tags.Device?.trim() || ride.DEVICETYPE?.trim(),
    sourceFilename: tags['Source Filename']?.trim(),
  };
}

// FIT binary parsing via fit-file-parser (for uploaded .fit files)
export async function parseFitFile(buffer: ArrayBuffer): Promise<Activity> {
  const { default: FitParser } = await import('fit-file-parser');
  const parser = new FitParser({ force: true, speedUnit: 'km/h', lengthUnit: 'km' });

  return new Promise((resolve, reject) => {
    parser.parse(buffer, (error: string | undefined, data: any) => {
      if (error) return reject(error);

      const session = data.sessions?.[0];
      const records = data.records ?? [];
      const fitLaps = data.laps ?? [];

      let cumDist = 0;
      const startTime = records[0]?.timestamp ? new Date(records[0].timestamp) : new Date();
      const startTimestamp = startTime.getTime();

      const samples: Sample[] = records.map((r: any) => {
        const secs = (new Date(r.timestamp).getTime() - startTimestamp) / 1000;
        if (r.distance != null) cumDist = r.distance;

        return {
          secs,
          km: cumDist,
          watts: r.power ?? 0,
          hr: r.heart_rate ?? 0,
          cad: r.cadence ?? 0,
          kph: r.speed != null ? r.speed : 0,
          alt: r.altitude ?? r.enhanced_altitude ?? 0,
          lat: r.position_lat ?? 0,
          lon: r.position_long ?? 0,
          slope: r.grade ?? 0,
          temp: r.temperature ?? 0,
          ...(r.left_right_balance != null && { lrBalance: r.left_right_balance }),
          ...(r.stance_time != null && { gct: r.stance_time }),
          ...(r.vertical_oscillation != null && { verticalOscillation: r.vertical_oscillation }),
          ...(r.step_length != null && { stepLength: r.step_length }),
        };
      });

      const laps: Lap[] = fitLaps.map((l: any, i: number) => {
        const lapStart = (new Date(l.start_time).getTime() - startTimestamp) / 1000;
        const lapEnd = lapStart + (l.total_elapsed_time ?? 0);
        return { name: `Lap ${i + 1}`, startSecs: lapStart, stopSecs: lapEnd };
      });

      resolve({
        startTime,
        sport: parseSport(session?.sport),
        athlete: 'Unknown',
        weightKg: session?.weight ?? 70,
        samples,
        laps,
        deviceName: data.file_id?.manufacturer,
        sourceFilename: undefined,
      });
    });
  });
}
