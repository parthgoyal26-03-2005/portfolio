import { ImageResponse } from "next/og";

export const alt = "Parth Goyal - Software Engineer & Product Builder";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          background: "#101112",
          color: "#f0f1ef",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "62px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 23,
          }}
        >
          <span>
            parthspace<span style={{ color: "#bbb0ef" }}>.</span>
          </span>
          <span style={{ color: "#a6d8d7", fontSize: 18 }}>
            Software engineer & product builder
          </span>
        </div>
        <div
          style={{ display: "flex", flexDirection: "column", marginTop: 85 }}
        >
          <span style={{ fontSize: 92 }}>
            Parth Goyal<span style={{ color: "#bbb0ef" }}>.</span>
          </span>
          <span style={{ fontSize: 43, color: "#b9c0ba", marginTop: 12 }}>
            Building products that feel alive.
          </span>
        </div>
        <div
          style={{
            display: "flex",
            marginTop: "auto",
            paddingTop: 25,
            borderTop: "1px solid #414541",
            justifyContent: "space-between",
            color: "#a6d8d7",
            fontSize: 18,
          }}
        >
          <span>Interfaces / Systems / Interactive products</span>
          <span>www.parthspace.in</span>
        </div>
      </div>
    ),
    size,
  );
}
