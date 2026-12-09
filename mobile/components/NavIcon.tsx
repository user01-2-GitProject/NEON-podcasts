import { StyleSheet, View } from "react-native";

export type NavIconName = "home" | "search" | "browse" | "library" | "create";

// The four line icons in the bottom nav, drawn with plain views so the app
// needs no icon library.
export function NavIcon({ name, color }: { name: NavIconName; color: string }) {
  const line = { borderColor: color };
  const fill = { backgroundColor: color };
  return (
    <View style={styles.box}>
      {name === "home" ? (
        <>
          <View style={[styles.roof, line]} />
          <View style={[styles.house, line]} />
        </>
      ) : null}
      {name === "search" ? (
        <>
          <View style={[styles.lens, line]} />
          <View style={[styles.handle, fill]} />
        </>
      ) : null}
      {name === "browse" ? (
        <>
          <View style={[styles.gridCell, line, { left: 2, top: 2 }]} />
          <View style={[styles.gridCell, line, { left: 12, top: 2 }]} />
          <View style={[styles.gridCell, line, { left: 2, top: 12 }]} />
          <View style={[styles.gridCell, line, { left: 12, top: 12 }]} />
        </>
      ) : null}
      {name === "library" ? (
        <>
          <View style={[styles.spine, fill, { left: 4 }]} />
          <View style={[styles.spine, fill, { left: 9 }]} />
          <View style={[styles.leaning, line]} />
        </>
      ) : null}
      {name === "create" ? (
        <>
          <View style={[styles.across, fill]} />
          <View style={[styles.down, fill]} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 22, height: 22 },
  roof: { position: "absolute", left: 4.5, top: 3.5, width: 13, height: 13, borderLeftWidth: 2, borderTopWidth: 2, transform: [{ rotate: "45deg" }] },
  house: { position: "absolute", left: 4, top: 10, width: 14, height: 10, borderWidth: 2, borderTopWidth: 0 },
  lens: { position: "absolute", left: 2, top: 2, width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  handle: { position: "absolute", left: 13, top: 16, width: 8, height: 2, transform: [{ rotate: "45deg" }] },
  spine: { position: "absolute", top: 3, width: 2, height: 17 },
  leaning: { position: "absolute", left: 13, top: 3, width: 6, height: 17, borderWidth: 2, transform: [{ rotate: "-12deg" }] },
  ring: { width: 20, height: 20, margin: 1, borderRadius: 10, borderWidth: 2 },
  gridCell: { position: "absolute", width: 8, height: 8, borderRadius: 1.5, borderWidth: 2 },
  across: { position: "absolute", left: 0, top: 9.5, width: 22, height: 3, borderRadius: 1.5 },
  down: { position: "absolute", left: 9.5, top: 0, width: 3, height: 22, borderRadius: 1.5 },
});
