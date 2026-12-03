// Gedeelde onderdelen. Gebruik: import { Button, Tag, Chip, ... } from "@/components/ui";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Modal, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { photoUrl } from "@/lib/events";
import { colors, fonts, sizes } from "@/styles/colors";

// <Button label="Toepassen" onPress={fn} /> groen. variant="secondary" groen omlijnd, "clear" rosé-rood omlijnd (filters).
export function Button({ label, onPress, variant = "primary", icon, style }) {
	return (
		<Pressable onPress={onPress} style={[styles.button, styles[variant], style]}>
			{icon}
			<Text
				style={[
					styles.buttonLabel,
					variant === "secondary" && styles.greenText,
					variant === "clear" && styles.roseText,
				]}
			>
				{label}
			</Text>
		</Pressable>
	);
}

// <Tag label="Expo" /> paars vakje met witte tekst.
export function Tag({ label, style }) {
	return (
		<View style={[styles.tag, style]}>
			<Text style={styles.tagLabel}>{label}</Text>
		</View>
	);
}

// <Chip label="03/05/2026" /> wit vakje. variant="purple" voor paars. Optioneel icon.
export function Chip({ label, variant = "white", icon, style }) {
	const isPurple = variant === "purple";
	return (
		<View style={[styles.chip, isPurple && styles.chipPurple, style]}>
			{icon}
			<Text style={[styles.chipLabel, isPurple && styles.whiteText]}>{label}</Text>
		</View>
	);
}

// Ronde foto. Zonder foto: paarse cirkel met de voorletter van name (publiq heeft geen foto's van gebruikers).
function AvatarCircle({ uri, name, size, selected, style }) {
	const circle = [
		styles.avatar,
		{ width: size, height: size, borderRadius: size / 2 },
		selected && styles.avatarSelected,
		style,
	];
	if (uri) {
		return <Image source={{ uri }} style={circle} contentFit="cover" />;
	}
	const letter = name?.trim().charAt(0).toUpperCase();
	return (
		<View style={[circle, styles.avatarEmpty]}>
			{letter ? <Text style={[styles.avatarLetter, { fontSize: Math.max(14, size * 0.4) }]}>{letter}</Text> : null}
		</View>
	);
}

// <Avatar uri={foto} size={56} selected name="Ahmed" /> ronde foto met naam eronder, groene rand als selected.
export function Avatar({ uri, size = 56, selected, name, style }) {
	return (
		<View style={[styles.avatarBox, style]}>
			<AvatarCircle uri={uri} name={name} size={size} selected={selected} />
			{name ? <Text style={[styles.avatarName, selected && styles.greenText]}>{name}</Text> : null}
		</View>
	);
}

// <AvatarStack uris={[foto1, foto2]} names={["Ahmed", "Sara"]} label="Ahmed and 2 others" /> overlappende avatars.
// names is optioneel (zelfde volgorde als uris), voor de voorletter als er geen foto is.
export function AvatarStack({ uris = [], names = [], label, size = 28, style }) {
	return (
		<View style={[styles.row, style]}>
			<View style={styles.row}>
				{uris.map((uri, index) => (
					<AvatarCircle
						key={index}
						uri={uri}
						name={names[index]}
						size={size}
						style={index > 0 && { marginLeft: -size / 3 }}
					/>
				))}
			</View>
			{label ? <Text style={styles.stackLabel}>{label}</Text> : null}
		</View>
	);
}

// <Heart saved={false} onPress={fn} /> rond groen hartje (opslaan).
export function Heart({ saved, onPress, size = 40, style }) {
	return (
		<Pressable
			onPress={onPress}
			style={[
				styles.heart,
				{ width: size, height: size, borderRadius: size / 2 },
				saved && styles.heartSaved,
				style,
			]}
		>
			<Ionicons name="heart" size={size * 0.5} color={saved ? colors.green : colors.white} />
		</Pressable>
	);
}

// <EventCard photo tag title date place onPress saved onSave /> grote kaart (Ontdekken).
// variant="grid" is de kleine kaart met price="€5" (geen price: geen badge).
// De hoek linksboven blijft vrij: publiq zet daar een AI-label van 32 px.
export function EventCard({ photo, tag, title, date, place, price, saved, onSave, onPress, variant = "large", style }) {
	const photoSource = photoUrl(photo, 400, 500);
	if (variant === "grid") {
		return (
			<Pressable onPress={onPress} style={[styles.grid, style]}>
				<View style={styles.gridPhotoBox}>
					<Image source={photoSource} style={styles.fill} contentFit="cover" />
					<LinearGradient colors={["transparent", colors.purple]} style={styles.gridFade} />
					<Heart saved={saved} onPress={onSave} size={28} style={styles.gridHeart} />
					{price ? (
						<View style={styles.price}>
							<Text style={styles.priceText}>{price}</Text>
						</View>
					) : null}
				</View>
				<Text style={styles.gridTitle} numberOfLines={2}>{title}</Text>
				<Text style={styles.smallText}>{date}</Text>
			</Pressable>
		);
	}
	return (
		<Pressable onPress={onPress} style={[styles.large, style]}>
			<Image source={photoSource} style={styles.fill} contentFit="cover" />
			<LinearGradient colors={["transparent", colors.purple]} style={styles.fill} />
			<Heart saved={saved} onPress={onSave} style={styles.largeHeart} />
			<View style={styles.largeText}>
				{tag ? <Tag label={tag} /> : null}
				<Text style={styles.largeTitle} numberOfLines={2}>{title}</Text>
				<Text style={styles.smallText}>{[date, place].filter(Boolean).join(" - ")}</Text>
			</View>
		</Pressable>
	);
}

// <BottomPanel visible title onClose clearLabel onClear applyLabel onApply>inhoud</BottomPanel> paneel van onderaf.
export function BottomPanel({ visible, title, onClose, clearLabel, onClear, applyLabel, onApply, children }) {
	return (
		<Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
			<Pressable style={styles.dim} onPress={onClose} />
			<View style={styles.panel}>
				<View style={styles.panelTop}>
					<Text style={styles.panelTitle}>{title}</Text>
					<Pressable onPress={onClose} hitSlop={12}>
						<Ionicons name="close" size={28} color={colors.green} />
					</Pressable>
				</View>
				{children}
				<View style={styles.panelButtons}>
					<Button label={clearLabel} variant="clear" onPress={onClear} style={styles.flex} />
					<Button label={applyLabel} onPress={onApply} style={styles.flex} />
				</View>
			</View>
		</Modal>
	);
}

// <SwitchRow label="Alleen gratis" value={waarde} onValueChange={setWaarde} /> rij met schakelaar.
export function SwitchRow({ label, description, value, onValueChange, style }) {
	return (
		<View style={[styles.switchRow, style]}>
			<View style={styles.flex}>
				<Text style={styles.text}>{label}</Text>
				{description ? <Text style={styles.smallText}>{description}</Text> : null}
			</View>
			<Switch
				value={value}
				onValueChange={onValueChange}
				trackColor={{ false: colors.background, true: colors.green }}
				thumbColor={colors.white}
			/>
		</View>
	);
}

// <EmptyState title text actionLabel onAction /> lege staat met groene link.
export function EmptyState({ title, text, actionLabel, onAction }) {
	return (
		<View style={styles.empty}>
			<Text style={styles.emptyTitle}>{title}</Text>
			{text ? <Text style={styles.text}>{text}</Text> : null}
			{actionLabel ? (
				<Pressable onPress={onAction}>
					<Text style={styles.emptyAction}>{actionLabel}</Text>
				</Pressable>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	fill: { ...StyleSheet.absoluteFillObject },
	row: { flexDirection: "row", alignItems: "center", gap: sizes.gap },
	text: { fontFamily: fonts.body, fontSize: sizes.text, color: colors.text },
	smallText: { fontFamily: fonts.body, fontSize: sizes.textSmall, color: colors.text },
	greenText: { color: colors.green },
	roseText: { color: colors.rosered },
	whiteText: { color: colors.text },

	button: {
		height: sizes.button,
		paddingHorizontal: sizes.padding,
		borderRadius: sizes.radius,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: sizes.gap,
	},
	primary: { backgroundColor: colors.green },
	secondary: { borderWidth: 1, borderColor: colors.green, backgroundColor: colors.background },
	clear: { borderWidth: 1, borderColor: colors.rosered },
	buttonLabel: { fontFamily: fonts.title, fontSize: sizes.text, color: colors.textOnGreen },

	tag: {
		alignSelf: "flex-start",
		backgroundColor: colors.purple,
		borderRadius: sizes.radiusSmall,
		paddingHorizontal: 10,
		paddingVertical: 4,
	},
	tagLabel: { fontFamily: fonts.title, fontSize: sizes.textSmall, color: colors.text },

	chip: {
		alignSelf: "flex-start",
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		backgroundColor: colors.white,
		borderRadius: sizes.radiusSmall,
		paddingHorizontal: 10,
		paddingVertical: 5,
	},
	chipPurple: { backgroundColor: colors.purple },
	chipLabel: { fontFamily: fonts.title, fontSize: sizes.textSmall, color: colors.textOnWhite },

	avatarBox: { alignItems: "center", gap: 4 },
	avatar: { backgroundColor: colors.purple, borderWidth: 1, borderColor: colors.white },
	avatarSelected: { borderWidth: 2, borderColor: colors.green },
	avatarEmpty: { alignItems: "center", justifyContent: "center" },
	avatarLetter: { fontFamily: fonts.bodyBold, color: colors.white, includeFontPadding: false },
	avatarName: { fontFamily: fonts.bodyBold, fontSize: sizes.textSmall, color: colors.text },
	stackLabel: { fontFamily: fonts.title, fontSize: sizes.textSmall, color: colors.text },

	heart: { backgroundColor: colors.green, alignItems: "center", justifyContent: "center" },
	heartSaved: { backgroundColor: colors.white },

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

	dim: { flex: 1, backgroundColor: colors.dim },
	panel: {
		backgroundColor: colors.background,
		borderTopLeftRadius: sizes.radius,
		borderTopRightRadius: sizes.radius,
		padding: 24,
		paddingBottom: 40,
		gap: sizes.padding,
	},
	panelTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
	panelTitle: { fontFamily: fonts.bodyBold, fontSize: sizes.title, color: colors.text },
	panelButtons: { flexDirection: "row", gap: sizes.gap, marginTop: sizes.padding },

	switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12 },

	empty: { padding: sizes.padding, gap: sizes.gap },
	emptyTitle: { fontFamily: fonts.title, fontSize: sizes.titleSmall, color: colors.text },
	emptyAction: {
		fontFamily: fonts.bodyBold,
		fontSize: sizes.textSmall,
		color: colors.green,
		textDecorationLine: "underline",
	},
});
