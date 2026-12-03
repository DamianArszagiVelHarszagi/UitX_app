// <EventCard photo={url} tag="Concert" title="..." date="03/05/2026" place="Molenbeek" onPress={fn} saved onSave={fn} />
// variant="large" (grote kaart, Ontdekken) of "grid" (kleine kaart met prijs, voor rijen en rasters). price="€5" is voor grid.
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Heart from "@/components/ui/heart";
import Tag from "@/components/ui/tag";
import { colors, fonts, sizes } from "@/styles/colors";

export default function EventCard({ photo, tag, title, date, place, price, saved, onSave, onPress, variant = "large", style }) {
	if (variant === "grid") {
		return (
			<Pressable onPress={onPress} style={[styles.grid, style]}>
				<View style={styles.gridPhotoBox}>
					<Image source={photo ? { uri: photo } : null} style={styles.fill} contentFit="cover" />
					<LinearGradient colors={["transparent", colors.purple]} style={styles.gridFade} />
					<Heart saved={saved} onPress={onSave} size={28} style={styles.gridHeart} />
					{price ? (
						<View style={styles.price}>
							<Text style={styles.priceText}>{price}</Text>
						</View>
					) : null}
				</View>
				<Text style={styles.gridTitle} numberOfLines={2}>{title}</Text>
				<Text style={styles.gridDate}>{date}</Text>
			</Pressable>
		);
	}
	return (
		<Pressable onPress={onPress} style={[styles.large, style]}>
			<Image source={photo ? { uri: photo } : null} style={styles.fill} contentFit="cover" />
			<LinearGradient colors={["transparent", colors.purple]} style={styles.fill} />
			<Heart saved={saved} onPress={onSave} style={styles.largeHeart} />
			<View style={styles.largeText}>
				{tag ? <Tag label={tag} /> : null}
				<Text style={styles.largeTitle}>{title}</Text>
				<Text style={styles.largeDate}>{[date, place].filter(Boolean).join(" - ")}</Text>
			</View>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	fill: { ...StyleSheet.absoluteFillObject },
	large: {
		height: 220,
		borderRadius: sizes.radiusLarge,
		overflow: "hidden",
		backgroundColor: colors.purple,
		justifyContent: "flex-end",
	},
	largeHeart: { position: "absolute", top: 16, right: 16 },
	largeText: { padding: 20, gap: sizes.gap },
	largeTitle: { fontFamily: fonts.title, fontSize: sizes.titleSmall, color: colors.text },
	largeDate: { fontFamily: fonts.body, fontSize: sizes.textSmall, color: colors.text },
	grid: { width: 160, gap: 4 },
	gridPhotoBox: { height: 190, borderRadius: sizes.radiusLarge, overflow: "hidden", backgroundColor: colors.purple },
	gridFade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 70 },
	gridHeart: { position: "absolute", top: 8, right: 8 },
	price: {
		position: "absolute",
		right: 0,
		bottom: 0,
		backgroundColor: colors.purple,
		borderTopLeftRadius: sizes.radius,
		paddingHorizontal: 12,
		paddingVertical: 4,
	},
	priceText: { fontFamily: fonts.bodyBold, fontSize: sizes.textSmall, color: colors.text },
	gridTitle: { fontFamily: fonts.title, fontSize: sizes.textSmall, color: colors.green },
	gridDate: { fontFamily: fonts.body, fontSize: sizes.textSmall, color: colors.text },
});