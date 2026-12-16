import {
  Map,
  AttributionControl,
  NavigationControl,
  Marker,
  setWorkerUrl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker?worker&url";
setWorkerUrl(workerUrl);
import { onSettled } from "solid-js";

function shuffle(array) {
  let currentIndex = array.length;

  while (currentIndex != 0) {
    let randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;

    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex],
      array[currentIndex],
    ];
  }
  return array;
}

export const CommunityMap = (props: any) => {
  onSettled(() => {
    const map = new Map({
      container: "community-map",
      style: "https://demotiles.maplibre.org/style.json",
      center: [0, 0],
      zoom: 1,
      hash: true,
      attributionControl: false,
    }).addControl(
      new AttributionControl({
        compact: true,
        customAttribution:
          'MapLibre contributors. | <a href="https://github.com/maplibre/maplibre.github.io">Edit on GitHub.</a>',
      }),
    );

    map.addControl(new NavigationControl());

    const lngs = props.members.map((person) => person.latlon[1]);
    const lats = props.members.map((person) => person.latlon[0]);

    map.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      { padding: 50 },
    );

    shuffle(JSON.parse(JSON.stringify(props.members))).forEach((person) => {
      const img = document.createElement("img");
      img.className = "marker";

      const anchor = document.createElement("a");
      anchor.href = `https://github.com/${person.github}`;
      anchor.title = person.github;

      anchor.append(img);

      img.addEventListener("load", () => {
        new Marker({ element: anchor })
          .setLngLat([person.latlon[1], person.latlon[0]])
          .addTo(map);
      });

      img.addEventListener("error", () => {
        if (import.meta.env.DEV) {
          console.error(`Failed to load avatar for ${person.github}`);
        }
      });

      img.src = `https://gh-avatars.maplibre.workers.dev/${person.github}`;
    });
  });

  return <div id="community-map"></div>;
};
