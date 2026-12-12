"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { NcaaSchoolPicker, type NcaaPickerTarget } from "@/components/NcaaSchoolPicker";
import { TeamLogo } from "@/components/TeamLogo";
import {
  NCAA_ACC_BOARD,
  NCAA_BIG12_BOARD,
  NCAA_BIGTEN_BOARD,
  NCAA_NATIONAL_BOARD,
  NCAA_SEC_BOARD,
  NCAA_SEASONS,
  baseChampionRaw,
  currentAcademicYear,
  decadeById,
  decadeForYear,
  formatUpcomingDate,
  formatYearLabel,
  isAddingChampion,
  isDecadeStartYear,
  isFutureAcademicYear,
  isTitleOverridden,
  latestChampions,
  mosaicGrid,
  nextPostseasonDate,
  contentionSchools,
  mergeContentionLeaders,
  schoolCountWithTitles,
  schoolTitleCount,
  schoolTitlesBySport,
  sportById,
  sportsBySeason,
  sportsForView,
  titleCell,
  titleLeaders,
  toggleChampionNames,
  totalTitles,
  type NcaaBoard,
  type NcaaFieldOverrides,
  type NcaaSchoolSportTitles,
  type NcaaSeason,
  type NcaaSport,
  type NcaaTitleCell,
  type NcaaTitleLeader,
  type NcaaTitleOverrides,
} from "@/lib/ncaa-championships";
import { fieldSlot } from "@/lib/ncaa-fields";
import { useNcaaStoredBoard } from "@/lib/ncaa-board-storage";
import { useNcaaNational } from "@/lib/ncaa-national-storage";
import { useNcaaSec } from "@/lib/ncaa-sec-storage";
import { conferencePickerPool } from "@/lib/ncaa-conference-members";
import { schoolById, type NcaaSchool } from "@/lib/ncaa-schools";
import { teamFillColors } from "@/lib/team-colors";

function championNames(
  sportId: string,
  year: string,
  overrides: NcaaTitleOverrides,
  fields: NcaaFieldOverrides,
  board: NcaaBoard,
): string[] {
  const cell = titleCell(sportId, year, overrides, fields, board);
  return cell.kind === "champions" ? cell.names : [];
}

function mosaicStyle(count: number, aspect?: number): CSSProperties {
  const { cols, rows } = mosaicGrid(count, aspect);
  return {
    "--ncaa-mosaic-cols": String(cols),
    "--ncaa-mosaic-rows": String(rows),
  } as CSSProperties;
}

function FieldLogos({
  schools,
}: {
  schools: NcaaSchool[];
}) {
  return (
    <span className="ncaa-field-logos" style={mosaicStyle(schools.length)}>
      {schools.map((school) => (
        <span key={school.id} className="ncaa-field-logo-slot">
          <TeamLogo team={school} fallback={school.abbreviation} />
        </span>
      ))}
    </span>
  );
}

function LatestCell({
  cell,
  onSelect,
}: {
  cell: NcaaTitleCell;
  onSelect: (school: NcaaSchool) => void;
}) {
  if (cell.kind === "upcoming") {
    return <span className="ncaa-latest-soon">{formatUpcomingDate(cell.date)}</span>;
  }
  if (cell.kind === "field") {
    return (
      <>
        {cell.date ? <span className="ncaa-latest-soon">{formatUpcomingDate(cell.date)}</span> : null}
        <FieldLogos schools={cell.schools} />
      </>
    );
  }
  if (cell.kind !== "champions") return null;
  return (
    <>
      {cell.names.map((name, index) => {
        const school = cell.schools[index] ?? null;
        const fill = teamFillColors(school?.color, school?.alternateColor, school?.id);
        return (
          <button
            key={`${name}-${index}`}
            type="button"
            className="ncaa-latest-chip"
            style={{ backgroundColor: fill.backgroundColor, color: fill.color }}
            onClick={() => school && onSelect(school)}
          >
            {school ? <TeamLogo team={school} onFill={fill.backgroundColor} /> : null}
            {school?.shortName ?? name}
          </button>
        );
      })}
    </>
  );
}

const ChampTile = memo(function ChampTile({
  school,
  name,
  compact,
  dimmed,
  onClick,
}: {
  school: NcaaSchool | null;
  name: string;
  compact?: boolean;
  dimmed?: boolean;
  onClick: () => void;
}) {
  const fill = teamFillColors(school?.color, school?.alternateColor, school?.id);
  return (
    <button
      type="button"
      className={`ncaa-tile${compact ? " is-compact" : ""}${dimmed ? " is-dim" : ""}`}
      style={{ backgroundColor: fill.backgroundColor, color: fill.color }}
      onClick={onClick}
      aria-label={school ? `Change champion, currently ${school.name}` : `Change champion, currently ${name}`}
    >
      {school ? (
        <TeamLogo
          team={school}
          className={compact ? "" : "ncaa-tile-logo"}
          onFill={fill.backgroundColor}
          fallback={school.abbreviation}
        />
      ) : null}
      <span className="ncaa-tile-name">{school?.shortName ?? name}</span>
    </button>
  );
});

const TitleCellView = memo(function TitleCellView({
  cell,
  year,
  sport,
  focusedId,
  overridden,
  decadeStart,
  onEdit,
}: {
  cell: NcaaTitleCell;
  year: string;
  sport: NcaaSport;
  focusedId: string | null;
  overridden: boolean;
  decadeStart: boolean;
  onEdit: (sport: NcaaSport, year: string) => void;
}) {
  const current = year === currentAcademicYear();
  const open = () => onEdit(sport, year);
  const slotClass = `ncaa-cell${current ? " is-current" : ""}${overridden ? " is-overridden" : ""}${decadeStart ? " is-decade-start" : ""}`;

  if (cell.kind === "field") {
    return (
      <button
        type="button"
        className={`${slotClass} is-field is-slot`}
        onClick={open}
        aria-label={`${sport.label} field for ${formatYearLabel(year)}, ${cell.names.length} remaining${cell.date ? `, next ${formatUpcomingDate(cell.date)}` : ""}`}
      >
        {cell.date ? <span className="ncaa-upcoming-date">{formatUpcomingDate(cell.date)}</span> : null}
        <FieldLogos schools={cell.schools} />
      </button>
    );
  }
  if (cell.kind === "upcoming") {
    return (
      <button
        type="button"
        className={`${slotClass} is-upcoming is-slot`}
        onClick={open}
        aria-label={`Add ${sport.label} champion for ${formatYearLabel(year)}. Next ${formatUpcomingDate(cell.date)}`}
      >
        <span className="ncaa-upcoming-date">{formatUpcomingDate(cell.date)}</span>
        <span className="ncaa-upcoming-label">Add</span>
      </button>
    );
  }
  if (cell.kind === "empty") {
    const future = isFutureAcademicYear(year);
    return (
      <button
        type="button"
        className={`${slotClass} is-empty is-slot${future ? " is-future" : ""}${!future && !current ? " is-blank" : ""}`}
        onClick={open}
        aria-label={`Add ${sport.label} champion for ${formatYearLabel(year)}`}
      >
        {future || current ? "TBD" : ""}
      </button>
    );
  }

  const split = cell.names.length > 1;
  return (
    <div
      className={`${slotClass} is-filled${split ? " is-split" : ""}`}
      style={split ? mosaicStyle(cell.names.length, 1.42) : undefined}
    >
      {cell.names.map((name, index) => {
        const school = cell.schools[index] ?? null;
        return (
          <ChampTile
            key={`${name}-${index}`}
            school={school}
            name={name}
            compact={split}
            dimmed={Boolean(focusedId && school && school.id !== focusedId)}
            onClick={open}
          />
        );
      })}
    </div>
  );
});

const YearChart = memo(function YearChart({
  board,
  season,
  selectedSportId,
  everySport,
  focusedId,
  overrides,
  fields,
  scrollRef,
  ready,
  onEdit,
  onSelectSport,
  onScroll,
  onShiftYear,
}: {
  board: NcaaBoard;
  season: NcaaSeason | "all";
  selectedSportId: string | null;
  everySport: boolean;
  focusedId: string | null;
  overrides: NcaaTitleOverrides;
  fields: NcaaFieldOverrides;
  scrollRef: RefObject<HTMLDivElement | null>;
  ready: boolean;
  onEdit: (sport: NcaaSport, year: string) => void;
  onSelectSport: (sportId: string) => void;
  onScroll: () => void;
  onShiftYear: (delta: number) => void;
}) {
  const sports = sportsForView(board.years, season, overrides, {
    everySport,
    board,
  });
  const groups = sportsBySeason(sports);
  const columns = `var(--ncaa-sport-col, 9.6rem) repeat(${board.years.length}, var(--ncaa-year-col, 6.2rem))`;

  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    if (!everySport || !ready) {
      scroller.classList.remove("is-dense", "is-micro", "is-clipped");
      scroller.style.removeProperty("--ncaa-cell-h");
      scroller.querySelector<HTMLElement>(".ncaa-grid")?.style.removeProperty("--ncaa-cell-h");
      return;
    }
    const run = () => fitEverySportGrid(scroller, sports.length, groups.length);
    run();
    const observer = new ResizeObserver(run);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [everySport, sports.length, groups.length, ready, scrollRef]);

  if (sports.length === 0) {
    return <p className="ncaa-empty">No titles in that season filter.</p>;
  }

  return (
    <div
      ref={scrollRef}
      className={`ncaa-grid-scroll${ready ? " is-ready" : ""}${everySport ? " is-every" : ""}`}
      tabIndex={0}
      role="region"
      aria-label={board.copy.chartAria}
      onScroll={onScroll}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          onShiftYear(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          onShiftYear(1);
        }
      }}
    >
      <div className="ncaa-grid" style={{ gridTemplateColumns: columns }}>
        <div className="ncaa-grid-corner">Sport</div>
        {board.chronoDecades.map((item, decadeIndex) => {
          const start =
            2 +
            board.chronoDecades.slice(0, decadeIndex).reduce(
              (total, decade) => total + decade.years.length,
              0,
            );
          return (
            <div
              key={item.id}
              className="ncaa-decade-span"
              style={{ gridColumn: `${start} / span ${item.years.length}`, gridRow: 1 }}
            >
              <span>{item.label}</span>
            </div>
          );
        })}
        {board.years.map((year, index) => (
          <div
            key={year}
            id={`ncaa-year-${year}`}
            data-ncaa-year={year}
            className={`ncaa-year-head${year === currentAcademicYear() ? " is-current" : ""}${isDecadeStartYear(year, board) ? " is-decade-start" : ""}`}
            style={{ gridColumn: index + 2, gridRow: 2 }}
          >
            {formatYearLabel(year)}
          </div>
        ))}
        {groups.map((group) => (
          <div key={group.season} className="ncaa-season-block">
            <div className="ncaa-season-label" style={{ gridColumn: "1 / -1" }}>
              <span>
                {group.season === "fall" ? "Fall" : group.season === "winter" ? "Winter" : "Spring"}
              </span>
            </div>
            {group.sports.map((sport) => (
              <SportRow
                key={sport.id}
                board={board}
                sport={sport}
                selected={selectedSportId === sport.id}
                focusedId={focusedId}
                overrides={overrides}
                fields={fields}
                onEdit={onEdit}
                onSelectSport={onSelectSport}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
});

const SportRow = memo(function SportRow({
  board,
  sport,
  selected,
  focusedId,
  overrides,
  fields,
  onEdit,
  onSelectSport,
}: {
  board: NcaaBoard;
  sport: NcaaSport;
  selected: boolean;
  focusedId: string | null;
  overrides: NcaaTitleOverrides;
  fields: NcaaFieldOverrides;
  onEdit: (sport: NcaaSport, year: string) => void;
  onSelectSport: (sportId: string) => void;
}) {
  const currentYear = currentAcademicYear();
  const currentCell = titleCell(sport.id, currentYear, overrides, fields, board);
  const nextDate =
    currentCell.kind === "champions"
      ? undefined
      : nextPostseasonDate(sport.id, currentYear, fields, board.data.upcoming, board.nextPostseason);
  return (
    <>
      <button
        type="button"
        className={`ncaa-sport-label${selected ? " is-selected" : ""}`}
        data-ncaa-sport={sport.id}
        aria-pressed={selected}
        onClick={() => onSelectSport(sport.id)}
      >
        <span className="ncaa-sport-full">{sport.label}</span>
        <span className="ncaa-sport-short">{sport.shortLabel}</span>
        {nextDate ? <span className="ncaa-sport-next">{formatUpcomingDate(nextDate)}</span> : null}
      </button>
      {board.years.map((year) => (
        <TitleCellView
          key={`${sport.id}-${year}`}
          cell={titleCell(sport.id, year, overrides, fields, board)}
          year={year}
          sport={sport}
          focusedId={focusedId}
          overridden={isTitleOverridden(overrides, sport.id, year)}
          decadeStart={isDecadeStartYear(year, board)}
          onEdit={onEdit}
        />
      ))}
    </>
  );
});

function LeaderRows({
  rows,
  focusedId,
  ranked,
  contentionIds,
  onSelect,
}: {
  rows: NcaaTitleLeader[];
  focusedId: string | null;
  ranked?: boolean;
  contentionIds?: Set<string>;
  onSelect: (school: NcaaSchool) => void;
}) {
  return (
    <ol
      className={`ncaa-leader-list${ranked ? " is-ranked" : ""}`}
      data-ncaa-leader-count={rows.length}
    >
      {rows.map((row) => {
        const inContention = Boolean(contentionIds?.has(row.school.id));
        return (
          <li
            key={row.school.id}
            data-ncaa-rank={row.rank}
            data-ncaa-contention={inContention ? "true" : undefined}
          >
            <button
              type="button"
              className={`${focusedId === row.school.id ? "is-active" : ""}${inContention ? " is-contention" : ""}`.trim()}
              onClick={() => onSelect(row.school)}
              aria-label={
                inContention
                  ? `${row.school.name}, ${row.titles} titles, in contention this year`
                  : undefined
              }
            >
              {ranked ? (
                <span className="ncaa-leader-rank">{row.rank > 0 ? row.rank : "—"}</span>
              ) : null}
              <TeamLogo team={row.school} />
              <span className="ncaa-leader-name">
                {row.school.shortName}
                {inContention ? <em className="ncaa-leader-live">In</em> : null}
              </span>
              <strong>{row.titles}</strong>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function SchoolTitlesPanel({
  school,
  groups,
  selectedSportId,
  emptySchool,
  emptyBoard,
  onSelectSport,
  onJumpYear,
}: {
  school: NcaaSchool;
  groups: NcaaSchoolSportTitles[];
  selectedSportId: string | null;
  emptySchool: string;
  emptyBoard: string;
  onSelectSport: (sportId: string) => void;
  onJumpYear: (year: string) => void;
}) {
  const fill = teamFillColors(school.color, school.alternateColor, school.id);
  const total = groups.reduce((sum, group) => sum + group.years.length, 0);
  const seasons = sportsBySeason(groups.map((group) => group.sport));
  const showSeasons = seasons.length > 1;

  return (
    <div className="ncaa-alltime-panel ncaa-school-titles" data-ncaa-school-titles={school.id}>
      <div className="ncaa-school-titles-identity" style={{ backgroundColor: fill.backgroundColor, color: fill.color }}>
        <TeamLogo team={school} onFill={fill.backgroundColor} />
        <div>
          <p className="ncaa-school-titles-name">{school.name}</p>
          <p className="ncaa-school-titles-count">
            {total
              ? `${total} ${total === 1 ? "title" : "titles"} · ${groups.length} ${groups.length === 1 ? "sport" : "sports"}`
              : emptySchool}
          </p>
        </div>
      </div>
      <div className="ncaa-alltime-scroll ncaa-school-titles-scroll">
        {groups.length === 0 ? (
          <p className="ncaa-empty">{emptyBoard}</p>
        ) : showSeasons ? (
          seasons.map((season) => {
            const items = groups.filter((group) => group.sport.season === season.season);
            if (items.length === 0) return null;
            return (
              <div key={season.season} className="ncaa-school-season">
                <p className="ncaa-school-season-label">
                  {season.season === "fall" ? "Fall" : season.season === "winter" ? "Winter" : "Spring"}
                </p>
                {items.map((group) => (
                  <SportTitleGroup
                    key={group.sport.id}
                    group={group}
                    selected={selectedSportId === group.sport.id}
                    onSelectSport={onSelectSport}
                    onJumpYear={onJumpYear}
                  />
                ))}
              </div>
            );
          })
        ) : (
          groups.map((group) => (
            <SportTitleGroup
              key={group.sport.id}
              group={group}
              selected={selectedSportId === group.sport.id}
              onSelectSport={onSelectSport}
              onJumpYear={onJumpYear}
            />
          ))
        )}
      </div>
    </div>
  );
}

function SportTitleGroup({
  group,
  selected,
  onSelectSport,
  onJumpYear,
}: {
  group: NcaaSchoolSportTitles;
  selected: boolean;
  onSelectSport: (sportId: string) => void;
  onJumpYear: (year: string) => void;
}) {
  return (
    <section
      className={`ncaa-school-sport${selected ? " is-selected" : ""}`}
      data-ncaa-sport-titles={group.sport.id}
    >
      <button
        type="button"
        className="ncaa-school-sport-head"
        aria-pressed={selected}
        onClick={() => onSelectSport(group.sport.id)}
      >
        <span>{group.sport.label}</span>
        <strong>{group.years.length}</strong>
      </button>
      <ul className="ncaa-school-years">
        {group.years.map((year) => (
          <li key={year}>
            <button
              type="button"
              className="ncaa-school-year"
              onClick={() => onJumpYear(year)}
              title={formatYearLabel(year)}
              aria-label={`${group.sport.label} ${formatYearLabel(year)}`}
            >
              {formatYearLabel(year)}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AllTimePanel({
  rows,
  focusedId,
  query,
  onQuery,
  onSelect,
  compact,
  contentionIds,
  searchAria,
}: {
  rows: NcaaTitleLeader[];
  focusedId: string | null;
  query: string;
  onQuery: (value: string) => void;
  onSelect: (school: NcaaSchool) => void;
  compact?: boolean;
  contentionIds?: Set<string>;
  searchAria: string;
}) {
  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? rows.filter(
        (row) =>
          row.school.name.toLowerCase().includes(needle) ||
          row.school.shortName.toLowerCase().includes(needle) ||
          row.school.abbreviation.toLowerCase().includes(needle),
      )
    : rows;

  return (
    <div className={compact ? "ncaa-alltime-panel" : "ncaa-alltime-panel is-modal"}>
      <input
        type="search"
        className="ncaa-alltime-search"
        placeholder="Search the full list"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        aria-label={searchAria}
      />
      {compact && !needle ? null : (
        <p className="ncaa-alltime-meta">
          {needle
            ? `${filtered.length} of ${rows.length} schools`
            : `${rows.length} schools`}
        </p>
      )}
      <div className={compact ? "ncaa-alltime-scroll" : "ncaa-alltime-full"}>
        {filtered.length ? (
          <LeaderRows
            rows={filtered}
            focusedId={focusedId}
            ranked
            contentionIds={contentionIds}
            onSelect={onSelect}
          />
        ) : (
          <p className="ncaa-empty">No schools match that search.</p>
        )}
      </div>
    </div>
  );
}

function fitEverySportGrid(
  scroller: HTMLElement,
  sportCount: number,
  seasonCount: number,
) {
  const grid = scroller.querySelector<HTMLElement>(".ncaa-grid");
  if (!grid || sportCount <= 0) return;

  scroller.classList.remove("is-dense", "is-micro");
  scroller.style.setProperty("--ncaa-cell-h", "4.35rem");
  grid.style.removeProperty("--ncaa-cell-h");

  const available = scroller.clientHeight;
  if (available < 80) return;

  const gridStyle = getComputedStyle(grid);
  const padding =
    parseFloat(gridStyle.paddingTop) + parseFloat(gridStyle.paddingBottom);
  const gap = parseFloat(gridStyle.rowGap || gridStyle.gap) || 2;
  const corner = scroller.querySelector<HTMLElement>(".ncaa-grid-corner");
  const headerH = corner?.getBoundingClientRect().height ?? 40;
  let seasonH = 0;
  scroller.querySelectorAll<HTMLElement>(".ncaa-season-label").forEach((el) => {
    const styles = getComputedStyle(el);
    seasonH +=
      el.getBoundingClientRect().height +
      parseFloat(styles.marginTop) +
      parseFloat(styles.marginBottom);
  });
  const leftover =
    available - padding - headerH - seasonH - (seasonCount + sportCount) * gap - 8;
  const fontSize = parseFloat(getComputedStyle(scroller).fontSize) || 16;
  const natural = fontSize * 4.35;
  const row = leftover / sportCount;
  if (row >= natural - 0.5) {
    scroller.style.removeProperty("--ncaa-cell-h");
    grid.style.removeProperty("--ncaa-cell-h");
    scroller.classList.remove("is-clipped");
    return;
  }
  let used = Math.max(7, row);
  scroller.style.setProperty("--ncaa-cell-h", `${used}px`);
  grid.style.setProperty("--ncaa-cell-h", `${used}px`);
  if (used < 42) scroller.classList.add("is-dense");
  if (used < 26) scroller.classList.add("is-micro");
  let usedHeight =
    padding + headerH + seasonH + (seasonCount + sportCount) * gap + used * sportCount;
  if (usedHeight > available + 1) {
    used = Math.max(7, used - (usedHeight - available) / sportCount);
    scroller.style.setProperty("--ncaa-cell-h", `${used}px`);
    grid.style.setProperty("--ncaa-cell-h", `${used}px`);
    usedHeight =
      padding + headerH + seasonH + (seasonCount + sportCount) * gap + used * sportCount;
  }
  scroller.classList.toggle("is-clipped", usedHeight > available + 1);
}

function scrollChartToYear(scroller: HTMLElement | null, year: string, behavior: ScrollBehavior) {
  const cell = scroller?.querySelector<HTMLElement>(`[data-ncaa-year="${CSS.escape(year)}"]`);
  const corner = scroller?.querySelector(".ncaa-grid-corner");
  if (!scroller || !cell || !corner) return;
  const targetLeft = corner.getBoundingClientRect().right + 6;
  const delta = cell.getBoundingClientRect().left - targetLeft;
  scroller.scrollTo({ left: Math.max(0, scroller.scrollLeft + delta), behavior });
}

function syncDecadeChip(id: string) {
  const row = document.querySelector<HTMLElement>(".ncaa-decades");
  const chip = document.querySelector<HTMLElement>(`[data-decade="${id}"]`);
  if (!row || !chip) return;
  row.scrollTo({
    left: chip.offsetLeft - row.clientWidth / 2 + chip.clientWidth / 2,
    behavior: "smooth",
  });
}

type NcaaBoardMemory = ReturnType<typeof useNcaaNational>;

export function NcaaBoardView({
  board,
  memory,
}: {
  board: NcaaBoard;
  memory: NcaaBoardMemory;
}) {
  const {
    overrides,
    fields,
    setChampion,
    restoreChampion,
    addContender,
    eliminateContender,
    restoreContender,
    setNextGame,
    clearContenders,
  } = memory;
  const [decadeId, setDecadeId] = useState(board.currentDecadeId);
  const [visibleYear, setVisibleYear] = useState(
    () => decadeById(board.currentDecadeId, board).years[0] ?? board.years.at(-1) ?? "",
  );
  const [season, setSeason] = useState<NcaaSeason | "all">("all");
  const [selectedSportId, setSelectedSportId] = useState<string | null>(null);
  const [everySport, setEverySport] = useState(false);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [picker, setPicker] = useState<NcaaPickerTarget | null>(null);
  const [allTimeOpen, setAllTimeOpen] = useState(false);
  const [allTimeQuery, setAllTimeQuery] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const didInit = useRef(false);
  const [chartReady, setChartReady] = useState(false);
  const decade = decadeById(decadeId, board);
  const selectedSport = sportById(selectedSportId ?? "", board);
  const championOnly = board.championOnly;
  const pickerPool = useMemo(() => conferencePickerPool(board.id), [board.id]);
  const contention = useMemo(
    () =>
      championOnly ? [] : contentionSchools(selectedSportId, overrides, fields, new Date(), board),
    [championOnly, selectedSportId, overrides, fields, board],
  );
  const contentionIds = useMemo(
    () => new Set(contention.map((school) => school.id)),
    [contention],
  );
  const allTime = useMemo(
    () =>
      mergeContentionLeaders(
        titleLeaders(null, null, overrides, selectedSportId, board),
        selectedSportId ? contention : [],
      ),
    [overrides, selectedSportId, contention, board],
  );
  const latest = useMemo(
    () => latestChampions(new Date(), overrides, fields, board),
    [overrides, fields, board],
  );
  const focusedSchool =
    (focusedId ? allTime.find((row) => row.school.id === focusedId)?.school : undefined) ??
    schoolById(focusedId);
  const focusedCount = focusedId ? schoolTitleCount(focusedId, overrides, selectedSportId, board) : 0;
  const focusedTitles = useMemo(
    () => (focusedId ? schoolTitlesBySport(focusedId, overrides, board) : []),
    [focusedId, overrides, board],
  );
  const crowns = totalTitles(overrides, selectedSportId, board);
  const schoolCount = schoolCountWithTitles(overrides, selectedSportId, board);
  const yearIndex = board.years.indexOf(visibleYear);
  const visibleYearRef = useRef(visibleYear);
  visibleYearRef.current = visibleYear;
  const measureRaf = useRef<number | null>(null);
  const ignoreScroll = useRef(false);

  const measureVisibleYear = useCallback(() => {
    const scroller = scrollRef.current;
    const corner = scroller?.querySelector(".ncaa-grid-corner");
    if (!scroller || !corner) return;
    const heads = scroller.querySelectorAll<HTMLElement>("[data-ncaa-year]");
    const edge = corner.getBoundingClientRect().right;
    const sample = heads[0]?.getBoundingClientRect().width || 80;
    const probe = edge + sample * 0.4;
    let year = board.years[0] ?? "";
    for (const head of heads) {
      if (head.getBoundingClientRect().left <= probe) year = head.dataset.ncaaYear ?? year;
    }
    if (!year) return;
    visibleYearRef.current = year;
    const nextDecade = decadeForYear(year, board);
    setVisibleYear((current) => (current === year ? current : year));
    setDecadeId((current) => (current === nextDecade.id ? current : nextDecade.id));
  }, [board]);

  const readVisibleYear = useCallback(() => {
    if (ignoreScroll.current) return;
    if (measureRaf.current != null) return;
    measureRaf.current = window.requestAnimationFrame(() => {
      measureRaf.current = null;
      if (ignoreScroll.current) return;
      measureVisibleYear();
    });
  }, [measureVisibleYear]);

  useEffect(() => {
    if (!allTimeOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAllTimeOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [allTimeOpen]);

  useLayoutEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    const start = decadeById(board.currentDecadeId, board).years[0] ?? board.years.at(-1);
    if (start) scrollChartToYear(scrollRef.current, start, "auto");
    measureVisibleYear();
    setChartReady(true);
  }, [board, measureVisibleYear]);

  useEffect(() => {
    syncDecadeChip(decadeId);
  }, [decadeId]);

  useLayoutEffect(() => {
    if (!chartReady) return;
    const year = visibleYearRef.current;
    if (!year) return;
    scrollChartToYear(scrollRef.current, year, "auto");
    measureVisibleYear();
  }, [everySport, season, chartReady, measureVisibleYear]);

  const selectSchool = (school: NcaaSchool) => {
    setFocusedId((current) => (current === school.id ? null : school.id));
  };

  const selectSport = useCallback((sportId: string) => {
    setSelectedSportId((current) => (current === sportId ? null : sportId));
  }, []);

  const openEditor = useCallback((sport: NcaaSport, year: string) => {
    const cell = titleCell(sport.id, year, overrides, fields, board);
    setPicker({
      sport,
      year,
      currentNames: cell.kind === "champions" ? cell.names : [],
    });
    setSelectedSportId(sport.id);
  }, [board, fields, overrides]);

  const jumpToYear = useCallback((year: string, behavior?: ScrollBehavior) => {
    const from = board.years.indexOf(visibleYearRef.current);
    const to = board.years.indexOf(year);
    const distance = Math.abs(to - from);
    const used = behavior ?? (distance <= 1 ? "smooth" : "auto");
    const scroller = scrollRef.current;
    ignoreScroll.current = true;
    scrollChartToYear(scroller, year, used);
    visibleYearRef.current = year;
    setVisibleYear(year);
    setDecadeId(decadeForYear(year, board).id);
    const finish = () => {
      ignoreScroll.current = false;
      measureVisibleYear();
    };
    if (used === "auto" || !scroller) {
      finish();
      return;
    }
    const onEnd = () => {
      scroller.removeEventListener("scrollend", onEnd);
      window.clearTimeout(fallback);
      finish();
    };
    const fallback = window.setTimeout(onEnd, 450);
    scroller.addEventListener("scrollend", onEnd, { once: true });
  }, [board, measureVisibleYear]);

  const jumpToDecade = (id: string) => {
    const year = decadeById(id, board).years[0];
    if (year) jumpToYear(year, "auto");
  };

  const shiftYear = useCallback((delta: number) => {
    const index = board.years.indexOf(visibleYearRef.current);
    const next = board.years[Math.max(0, Math.min(board.years.length - 1, (index < 0 ? 0 : index) + delta))];
    if (next) jumpToYear(next, "smooth");
  }, [board, jumpToYear]);

  return (
    <div className={`ncaa-national${everySport ? " is-every" : ""}`}>
      {latest.length > 0 ? (
        <section className="ncaa-latest" aria-label={board.copy.latestAria}>
          <div className="ncaa-latest-copy">
            <p className="ncaa-latest-kicker">{currentAcademicYear()}</p>
            <h2>This year so far</h2>
          </div>
          <ul className="ncaa-latest-list">
            {latest.map((item) => (
              <li key={item.sport.id}>
                <button
                  type="button"
                  className={`ncaa-latest-sport${selectedSportId === item.sport.id ? " is-selected" : ""}`}
                  onClick={() => selectSport(item.sport.id)}
                >
                  {item.sport.shortLabel}
                </button>
                <LatestCell cell={item.cell} onSelect={selectSchool} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="ncaa-toolbar">
        <div className="ncaa-year-shift" role="group" aria-label="Move one year">
          <button
            type="button"
            aria-label="Earlier year"
            disabled={yearIndex <= 0}
            onClick={() => shiftYear(-1)}
          >
            ‹
          </button>
          <span className="ncaa-visible-year">{formatYearLabel(visibleYear)}</span>
          <button
            type="button"
            aria-label="Later year"
            disabled={yearIndex < 0 || yearIndex >= board.years.length - 1}
            onClick={() => shiftYear(1)}
          >
            ›
          </button>
        </div>
        <div className="ncaa-decades" role="navigation" aria-label="Jump to decade">
          {board.decades.map((item) => (
            <button
              key={item.id}
              type="button"
              data-decade={item.id}
              aria-current={item.id === decadeId ? "true" : undefined}
              className={item.id === decadeId ? "active" : ""}
              onClick={() => jumpToDecade(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="ncaa-seasons" role="group" aria-label="Season">
          <button
            type="button"
            className={season === "all" ? "active" : ""}
            onClick={() => setSeason("all")}
          >
            All
          </button>
          {NCAA_SEASONS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={season === item.id ? "active" : ""}
              onClick={() => setSeason(item.id)}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className={everySport ? "active" : ""}
            onClick={() => setEverySport((current) => !current)}
          >
            {everySport ? "Current view" : "Every sport"}
          </button>
          <button type="button" className="ncaa-alltime-btn" onClick={() => setAllTimeOpen(true)}>
            All-time list
          </button>
        </div>
      </div>

      <p className={`ncaa-focus${focusedSchool || selectedSport ? "" : " is-empty"}`}>
        {focusedSchool ? (
          <>
            Highlighting {focusedSchool.name}
            {focusedCount
              ? ` · ${focusedCount} ${selectedSport ? `${selectedSport.label} titles` : board.copy.titlesNoun}`
              : ""}
            {selectedSport ? ` · ${selectedSport.label} all-time` : ""}
          </>
        ) : selectedSport ? (
          <span>
            {selectedSport.label} {board.copy.sportRanks}
            {nextPostseasonDate(
              selectedSport.id,
              currentAcademicYear(),
              fields,
              board.data.upcoming,
              board.nextPostseason,
            )
              ? ` Next postseason game ${formatUpcomingDate(
                  nextPostseasonDate(
                    selectedSport.id,
                    currentAcademicYear(),
                    fields,
                    board.data.upcoming,
                    board.nextPostseason,
                  ) ?? "",
                )}.`
              : ""}
          </span>
        ) : (
          <span>
            {board.copy.yearHint}
          </span>
        )}
        <button
          type="button"
          className="ghost-btn"
          onClick={() => {
            setFocusedId(null);
            setSelectedSportId(null);
          }}
          disabled={!focusedSchool && !selectedSport}
        >
          Clear
        </button>
      </p>

      <div className="ncaa-layout">
        <section className="ncaa-chart" aria-labelledby="ncaa-chart-label">
          <header className="ncaa-chart-head">
            <h2 id="ncaa-chart-label">{decade.label}</h2>
            <p>
              {formatYearLabel(decade.years[0] ?? "")} – {formatYearLabel(decade.years.at(-1) ?? "")}
              {visibleYear ? ` · viewing ${formatYearLabel(visibleYear)}` : ""}
            </p>
          </header>
          <YearChart
            board={board}
            season={season}
            selectedSportId={selectedSportId}
            everySport={everySport}
            focusedId={focusedId}
            overrides={overrides}
            fields={fields}
            scrollRef={scrollRef}
            ready={chartReady}
            onEdit={openEditor}
            onSelectSport={selectSport}
            onScroll={readVisibleYear}
            onShiftYear={shiftYear}
          />
        </section>
        <aside className="ncaa-leaders" aria-label={board.copy.leadersAria}>
          <section id="ncaa-all-time" className="ncaa-alltime-section">
            {focusedSchool ? (
              <>
                <div className="ncaa-alltime-head">
                  <h2>Titles</h2>
                  <button type="button" className="ghost-btn" onClick={() => setFocusedId(null)}>
                    Back to list
                  </button>
                </div>
                <SchoolTitlesPanel
                  school={focusedSchool}
                  groups={focusedTitles}
                  selectedSportId={selectedSportId}
                  emptySchool={board.copy.emptySchool}
                  emptyBoard={board.copy.emptyBoard}
                  onSelectSport={selectSport}
                  onJumpYear={(year) => jumpToYear(year, "auto")}
                />
              </>
            ) : (
              <>
                <div className="ncaa-alltime-head">
                  <h2>{selectedSport ? `${selectedSport.label} all-time` : "All-time"}</h2>
                  <button type="button" className="ghost-btn" onClick={() => setAllTimeOpen(true)}>
                    Full list
                  </button>
                </div>
                <p className="ncaa-alltime-meta">
                  {selectedSport ? `${selectedSport.label} ranks · ` : ""}
                  {schoolCount} schools · {crowns.toLocaleString()} titles
                  {contention.length
                    ? ` · ${contention.length} in contention this year`
                    : ""}
                </p>
                <AllTimePanel
                  rows={allTime}
                  focusedId={focusedId}
                  query={allTimeQuery}
                  onQuery={setAllTimeQuery}
                  onSelect={selectSchool}
                  compact
                  contentionIds={contentionIds}
                  searchAria={board.copy.searchAria}
                />
              </>
            )}
          </section>
        </aside>
      </div>

      {allTimeOpen ? (
        <div className="modal-backdrop" onClick={() => setAllTimeOpen(false)} role="presentation">
          <div
            className="modal-card ncaa-alltime-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ncaa-alltime-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="modal-header">
              <div>
                <p className="eyebrow">{selectedSport ? selectedSport.label : board.copy.allTimeEyebrow}</p>
                <h2 id="ncaa-alltime-title">{selectedSport ? `${selectedSport.label} all-time` : "All-time list"}</h2>
                <p>
                  {schoolCount} schools · {crowns.toLocaleString()}{" "}
                  {selectedSport ? `${selectedSport.label} titles` : "crowns from the year-by-year board"}
                </p>
              </div>
              <button type="button" className="ghost-btn" onClick={() => setAllTimeOpen(false)}>
                Close
              </button>
            </header>
            <AllTimePanel
              rows={allTime}
              focusedId={focusedId}
              query={allTimeQuery}
              onQuery={setAllTimeQuery}
              contentionIds={contentionIds}
              searchAria={board.copy.searchAria}
              onSelect={(school) => {
                selectSchool(school);
                setAllTimeOpen(false);
              }}
            />
          </div>
        </div>
      ) : null}

      {picker ? (
        <NcaaSchoolPicker
          target={{
            ...picker,
            currentNames: championNames(picker.sport.id, picker.year, overrides, fields, board),
          }}
          field={fieldSlot(picker.sport.id, picker.year, fields)}
          originalRaw={baseChampionRaw(picker.sport.id, picker.year, board) ?? ""}
          seededDate={
            nextPostseasonDate(
              picker.sport.id,
              picker.year,
              fields,
              board.data.upcoming,
              board.nextPostseason,
            ) ?? ""
          }
          mode={championOnly ? "champion" : "field"}
          pool={pickerPool}
          onPick={(name) => {
            // Champion pick must not open the school titles panel; keep the all-time list.
            if (championOnly) {
              const current = championNames(picker.sport.id, picker.year, overrides, fields, board);
              const adding = isAddingChampion(current, name);
              setChampion(picker.sport.id, picker.year, toggleChampionNames(current, name));
              if (adding) setPicker(null);
              return;
            }
            setChampion(picker.sport.id, picker.year, name);
            setPicker(null);
          }}
          onClear={() => {
            setChampion(picker.sport.id, picker.year, "");
          }}
          onRestore={() => {
            restoreChampion(picker.sport.id, picker.year);
          }}
          onAddTeam={(name) => addContender(picker.sport.id, picker.year, name)}
          onEliminate={(name) => eliminateContender(picker.sport.id, picker.year, name)}
          onRestoreTeam={(name) => restoreContender(picker.sport.id, picker.year, name)}
          onSetDate={(nextDate) => setNextGame(picker.sport.id, picker.year, nextDate)}
          onClearField={() => clearContenders(picker.sport.id, picker.year)}
          onClose={() => setPicker(null)}
        />
      ) : null}
    </div>
  );
}

export function NcaaNationalTab() {
  const memory = useNcaaNational();
  return <NcaaBoardView board={NCAA_NATIONAL_BOARD} memory={memory} />;
}

export function NcaaAccTab() {
  const memory = useNcaaStoredBoard("cfb26-ncaa-acc-v1", NCAA_ACC_BOARD);
  return <NcaaBoardView key="acc" board={NCAA_ACC_BOARD} memory={memory} />;
}

export function NcaaSecTab() {
  const memory = useNcaaSec();
  return <NcaaBoardView board={NCAA_SEC_BOARD} memory={memory} />;
}

export function NcaaBig12Tab() {
  const memory = useNcaaStoredBoard("cfb26-ncaa-big12-v1", NCAA_BIG12_BOARD);
  return <NcaaBoardView key="big12" board={NCAA_BIG12_BOARD} memory={memory} />;
}

export function NcaaBigTenTab() {
  const memory = useNcaaStoredBoard("cfb26-ncaa-bigten-v1", NCAA_BIGTEN_BOARD);
  return <NcaaBoardView key="bigten" board={NCAA_BIGTEN_BOARD} memory={memory} />;
}
