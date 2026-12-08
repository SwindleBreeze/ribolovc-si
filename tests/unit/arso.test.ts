import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { flowLevel, normalizeName, parseArsoHydro, pickStation, stationFlowLevel } from '@/lib/water/arso';

// Records copied from the live feed (hidro_podatki_zadnji.xml, 2026-12-08).
const xml = fs.readFileSync('tests/fixtures/arso.xml', 'utf8');

describe('ARSO hydro feed', () => {
  const stations = parseArsoHydro(xml);

  it('parses the live format: wgs84 coordinates, numeric entities, thresholds', () => {
    expect(stations).toHaveLength(4);
    expect(stations[0]).toMatchObject({
      code: '8080',
      river: 'Soča',
      place: 'Kobarid I',
      lat: 46.24748,
      lon: 13.58641,
      level: 78,
      flow: 14.4,
      waterTemp: 4.7,
      flowClass: 'mali pretok',
      floodFlow: 400,
      floodLevel: null,
    });
  });

  it('falls back to the level class where flow is not measured, and reads empty tags as missing', () => {
    expect(stations[2]).toMatchObject({ river: 'Drava', flow: null, waterTemp: null, flowClass: 'mali vodostaj', floodLevel: 289 });
  });

  it('still reads the older ge_ coordinate names and decimal entities', () => {
    const s = parseArsoHydro('<postaja sifra="1"><reka>A &amp; B</reka></postaja><postaja sifra="2" ge_sirina="46" ge_dolzina="14"><reka>Ko&#382;bana</reka></postaja>');
    expect(s).toHaveLength(1);
    expect(s[0].river).toBe('Kožbana');
  });

  it('picks the nearest station on the same water only', () => {
    expect(pickStation(stations, { coords: [46.25, 13.6], water: 'Soča' })?.code).toBe('8080');
    expect(pickStation(stations, { coords: [46.25, 13.6], water: 'Krka' })).toBeNull();
    expect(pickStation(stations, { coords: [46.25, 13.6] })).toBeNull();
  });

  it('ignores same-river stations that are too far away', () => {
    expect(pickStation(stations, { coords: [46.7, 13.6], water: 'Soča' })).toBeNull();
  });

  it('honours an explicit station code', () => {
    const s = pickStation(stations, { coords: [46.0, 14.0], water: 'Soča', arsoStation: '5030' });
    expect(s?.river).toBe('Ljubljanica');
    expect(s?.distanceKm).toBeGreaterThan(15);
  });

  it('maps the classes the feed uses to levels', () => {
    expect(flowLevel('mali pretok')).toBe('low');
    expect(flowLevel('običajni pretok')).toBe('normal');
    expect(flowLevel('veliki pretok')).toBe('high');
    expect(flowLevel('mali vodostaj')).toBe('low');
    expect(flowLevel('obi\u010Dajni vodostaj')).toBe('normal');
    expect(flowLevel('veliki vodostaj')).toBe('high');
    expect(flowLevel('!! brez neg. znacilnih vrednosti !!')).toBeNull();
    expect(flowLevel('prvi visokovodni pretok')).toBe('flood');
    expect(flowLevel(null)).toBeNull();
    expect(stationFlowLevel(stations[1])).toBe('high');
    expect(stationFlowLevel(stations[3])).toBeNull();
  });

  it('calls it a flood once flow or level passes the first warning threshold', () => {
    expect(stationFlowLevel({ ...stations[1], flow: 95 })).toBe('flood');
    expect(stationFlowLevel({ ...stations[2], level: 300 })).toBe('flood');
  });

  it('normalises Slovenian names', () => {
    expect(normalizeName('Šmartinsko jezero')).toBe('smartinskojezero');
    expect(normalizeName('Soča')).toBe('soca');
  });
});
