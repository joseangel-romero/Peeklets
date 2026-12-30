<script lang="ts" module>
  const PATHS = {
    file: 'M6 3h8l4 4v14H6zM14 3v4h4',
    x: 'M6 6l12 12M18 6L6 18',
    swap: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',
    up: 'M12 19V5M6 11l6-6 6 6',
    down: 'M12 5v14M6 13l6 6 6-6',
    right: 'M5 12h14M13 6l6 6-6 6',
    left: 'M19 12H5M11 6l-6 6 6 6',
    undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-3',
    redo: 'M16 5l4 4-4 4M20 9H10a5 5 0 000 10h3',
    turnRight: 'M19 5v5h-5M18.500 10A7.500 7.500 0 1 0 19.500 14',
    turnLeft: 'M5 5v5h5M5.500 10A7.500 7.500 0 1 1 4.500 14',
    split: 'M4 4h6v16H4zM14 4h6v16h-6z',
    play: 'M8 5l11 7-11 7z',
    pause: 'M8 5v14M16 5v14',
    sound: 'M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4',
    options: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5',
    download: 'M12 4v11M7.5 10.5L12 15l4.500-4.500M5 20h14',
    export: 'M12 15V4M7.5 8.5L12 4l4.5 4.5M5 14v6h14v-6',
    history: 'M4 12a8 8 0 108-8 8 8 0 00-6.5 3.4M5 3.5V8h4.500M12 8v4.500l3 1.500',
    search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l4.500 4.500',
    trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
    spark: 'M12 4l1.900 5.100L19 11l-5.100 1.900L12 18l-1.900-5.100L5 11l5.100-1.900zM19 4v3M17.500 5.500h3',
    image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.500 9.500h.01',
    qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2',
    link: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.200 1.200M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.200-1.200',
    clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2',
    chevron: 'M7 10l5 5 5-5',
    unfold: 'M12 3v6M9 6l3-3 3 3M12 21v-6M9 18l3 3 3-3M4 12h16',
  };
  export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
  let { name, size = 18 }: { name: IconName; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
