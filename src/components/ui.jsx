// Gedeelde onderdelen. Gebruik: import { Button, Tag, Chip, ... } from "@/components/ui";
// Maten komen uit Figma (Ontdekken, Concerten, filters, lege staat). Animaties met react-native-reanimated.
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import {
	KeyboardAvoidingView,
	Modal,
	Platform,
	Pressable,
	StyleSheet,
	Text,
	View,
	useWindowDimensions,
} from "react-native";
import Animated, {
	Easing,
	FadeIn,
	useAnimatedStyle,
	useSharedValue,
	withSequence,
	withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { photoUrl } from "@/lib/events";
import { colors, fonts, sizes } from "@/styles/colors";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Maakt iets kort kleiner bij indrukken (feedback onder je vinger).
function usePressScale(pressedScale) {
	const scale = useSharedValue(1);
	const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
	return {
		style,
		onPressIn: () => scale.set(withTiming(pressedScale, { duration: 100 })),
		onPressOut: () => scale.set(withTiming(1, { duration: 150 })),
	};
}

// <Button label="Toepassen" onPress={fn} /> groen. variant="secondary" groen omlijnd, "clear" rosé-rood omlijnd (filters).
export function Button({ label, onPress, variant = "primary", icon, style }) {
	const press = usePressScale(0.96);
	return (
		<AnimatedPressable
			onPress={onPress}
			onPressIn={press.onPressIn}
			onPressOut={press.onPressOut}
			accessibilityRole="button"
			style={[styles.button, styles[variant], style, press.style]}
		>
			{icon}
			<Text
				numberOfLines={1}
				style={[
					styles.buttonLabel,
					variant === "secondary" && styles.greenText,
					variant === "clear" && styles.roseText,
				]}
			>
				{label}
			</Text>
		</AnimatedPressable>
	);
}

// <Tag label="Expo" /> paars vakje met witte tekst.
export function Tag({ label, style }) {
	return (
		<View style={[styles.tag, style]}>
			<Text style={styles.tagLabel} numberOfLines={1}>{label}</Text>
		</View>
	);
}

// <Chip label="03/05/2026" /> wit vakje. variant="purple" voor paars. Optioneel icon.
export function Chip({ label, variant = "white", icon, style }) {
	const isPurple = variant === "purple";
	return (
		<View style={[styles.chip, isPurple && styles.chipPurple, style]}>
			{icon}
			<Text style={[styles.chipLabel, isPurple && styles.whiteText]} numberOfLines={1}>{label}</Text>
		</View>
	);
}

// Ronde foto. Zonder foto: paarse cirkel met de voorletter van name (publiq heeft geen foto's van gebruikers).
export function AvatarCircle({ uri, name, size, selected, style }) {
	const circle = [
		styles.avatar,
		{ width: size, height: size, borderRadius: size / 2 },
		selected && styles.avatarSelected,
		style,
	];
	if (uri) {
		return <Image source={{ uri }} style={circle} contentFit="cover" transition={150} />;
	}
	const letter = typeof name === "string" ? name.trim().charAt(0).toUpperCase() : "";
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
			{name ? (
				<Text style={[styles.avatarName, { maxWidth: size + 24 }, selected && styles.greenText]} numberOfLines={1}>
					{name}
				</Text>
			) : null}
		</View>
	);
}

// <AvatarStack uris={[foto1, foto2]} names={["Ahmed", "Sara"]} label="Ahmed and 2 others" /> overlappende avatars.
// names is optioneel (zelfde volgorde als uris), voor de voorletter als er geen foto is.
export function AvatarStack({ uris, names, label, size = 28, style }) {
	return (
		<View style={[styles.row, style]}>
			<View style={styles.row}>
				{(uris ?? []).map((uri, index) => (
					<AvatarCircle
						key={index}
						uri={uri}
						name={names?.[index]}
						size={size}
						style={index > 0 && { marginLeft: -size / 3 }}
					/>
				))}
			</View>
			{label ? <Text style={styles.stackLabel} numberOfLines={1}>{label}</Text> : null}
		</View>
	);
}

// <Heart saved={false} onPress={fn} /> rond groen hartje (opslaan). Het hartje "popt" als het aan gaat.
export function Heart({ saved, onPress, size = 40, style }) {
	const press = usePressScale(0.9);
	const pop = useSharedValue(1);
	const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));

	function toggle() {
		if (!saved) {
			pop.set(withSequence(withTiming(1.3, { duration: 120 }), withTiming(1, { duration: 180 })));
		}
		onPress?.();
	}

	return (
		<AnimatedPressable
			onPress={toggle}
			onPressIn={press.onPressIn}
			onPressOut={press.onPressOut}
			hitSlop={8}
			accessibilityRole="button"
			accessibilityLabel={saved ? "Niet meer bewaren" : "Bewaren"}
			style={[
				styles.heart,
				{ width: size, height: size, borderRadius: size / 2 },
				saved && styles.heartSaved,
				style,
				press.style,
			]}
		>
			<Animated.View style={popStyle}>
				<Ionicons name="heart" size={size * 0.5} color={saved ? colors.green : colors.white} />
			</Animated.View>
		</AnimatedPressable>
	);
}

// <EventCard photo tag title date place onPress saved onSave /> grote liggende kaart (Ontdekken).
// variant="grid" is de kleine kaart met price="€5" (geen price: geen badge).
// De hoek linksboven blijft vrij: publiq zet daar een AI-label van 32 px. Daarom staat de tag onderaan.
export function EventCard({ photo, tag, title, date, place, price, saved, onSave, onPress, variant = "large", style }) {
	if (variant === "grid") {
		const gridPhoto = photoUrl(photo, 400, 500);
		return (
			<Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={[styles.grid, style]}>
				<View style={styles.gridPhotoBox}>
					<Image
						source={gridPhoto}
						style={styles.fill}
						contentFit="cover"
						transition={200}
						onError={(event) => console.warn("Foto laadt niet:", gridPhoto, event.error)}
					/>
					<LinearGradient
						colors={["rgba(52, 12, 127, 0)", "rgba(52, 12, 127, 0.5)"]}
						locations={[0.6, 1]}
						style={styles.fill}
					/>
					<Heart saved={saved} onPress={onSave} size={28} style={styles.gridHeart} />
					{price ? (
						<View style={styles.price}>
							<Text style={styles.priceText} numberOfLines={1}>{price}</Text>
						</View>
					) : null}
				</View>
				<View style={styles.gridInfo}>
					<Text style={styles.gridTitle} numberOfLines={2}>{title}</Text>
					{date ? <Text style={styles.smallText} numberOfLines={1}>{date}</Text> : null}
				</View>
			</Pressable>
		);
	}

	const dateAndPlace = [date, place].filter(Boolean).join(" - ");
	const largePhoto = photoUrl(photo, 1080, 640);
	return (
		<Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={[styles.large, style]}>
			<Image
				source={largePhoto}
				style={styles.fill}
				contentFit="cover"
				transition={200}
				onError={(event) => console.warn("Foto laadt niet:", largePhoto, event.error)}
			/>
			<LinearGradient
				colors={["rgba(52, 12, 127, 0)", "rgba(52, 12, 127, 0.75)"]}
				locations={[0.35, 1]}
				style={styles.fill}
			/>
			<Heart saved={saved} onPress={onSave} style={styles.largeHeart} />
			<View style={styles.largeText}>
				{tag ? <Tag label={tag} style={styles.largeTag} /> : null}
				<Text style={styles.largeTitle} numberOfLines={2}>{title}</Text>
				{dateAndPlace ? <Text style={styles.text} numberOfLines={1}>{dateAndPlace}</Text> : null}
			</View>
		</Pressable>
	);
}

// <BottomPanel visible title onClose clearLabel onClear applyLabel onApply>inhoud</BottomPanel> paneel van onderaf.
// Het paneel schuift omhoog en de achtergrond fadet in. Bij sluiten blijft de inhoud staan tot het paneel weg is.
export function BottomPanel({ visible, title, onClose, clearLabel, onClear, applyLabel, onApply, children }) {
	const insets = useSafeAreaInsets();
	const { height } = useWindowDimensions();
	const progress = useSharedValue(0);
	const [mounted, setMounted] = useState(visible);
	const [shown, setShown] = useState({ title, children });

	if (visible && !mounted) {
		setMounted(true);
	}
	if (visible && (shown.title !== title || shown.children !== children)) {
		setShown({ title, children });
	}

	useEffect(() => {
		if (visible) {
			progress.set(withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) }));
			return;
		}
		progress.set(
			withTiming(0, { duration: 220, easing: Easing.in(Easing.cubic) }, (finished) => {
				"worklet";
				if (finished) {
					scheduleOnRN(setMounted, false);
				}
			}),
		);
	}, [visible, progress]);

	const dimStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
	const panelStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - progress.get()) * height }] }));

	return (
		<Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
			<View style={styles.modal}>
				<Animated.View style={[styles.dim, dimStyle]}>
					<Pressable style={styles.flex} onPress={onClose} accessibilityLabel="Sluiten" />
				</Animated.View>
				<KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
					<Animated.View style={[styles.panel, { paddingBottom: Math.max(insets.bottom, 24) }, panelStyle]}>
						<View style={styles.panelTop}>
							<Text style={styles.panelTitle} numberOfLines={1}>{shown.title}</Text>
							<Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Sluiten">
								<Ionicons name="close" size={28} color={colors.green} />
							</Pressable>
						</View>
						{shown.children}
						<View style={styles.panelButtons}>
							<Button label={clearLabel} variant="clear" onPress={onClear} style={styles.flex} />
							<Button label={applyLabel} onPress={onApply} style={styles.flex} />
						</View>
					</Animated.View>
				</KeyboardAvoidingView>
			</View>
		</Modal>
	);
}

// <SwitchRow label="Alleen gratis" value={waarde} onValueChange={setWaarde} /> rij met schakelaar.
// De hele rij is aanklikbaar. Het bolletje schuift en de baan wordt groen.
export function SwitchRow({ label, description, value, onValueChange, style }) {
	const on = Boolean(value);
	return (
		<Pressable
			onPress={() => onValueChange?.(!on)}
			accessibilityRole="switch"
			accessibilityLabel={label}
			accessibilityState={{ checked: on }}
			style={[styles.switchRow, style]}
		>
			<View style={styles.flex}>
				<Text style={styles.text}>{label}</Text>
				{description ? <Text style={styles.smallText}>{description}</Text> : null}
			</View>
			<Animated.View style={[styles.track, on && styles.trackOn]}>
				<Animated.View style={[styles.thumb, on && styles.thumbOn]} />
			</Animated.View>
		</Pressable>
	);
}

// <EmptyState title text actionLabel onAction /> lege staat met groene link. Fadet zacht in.
export function EmptyState({ title, text, actionLabel, onAction }) {
	return (
		<Animated.View entering={FadeIn.duration(300)} style={styles.empty}>
			<Text style={styles.emptyTitle}>{title}</Text>
			{text ? <Text style={styles.text}>{text}</Text> : null}
			{actionLabel ? (
				<Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
					<Text style={styles.emptyAction}>{actionLabel}</Text>
				</Pressable>
			) : null}
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	// absoluteFillObject bestaat niet meer in React Native 0.88, alleen absoluteFill.
	fill: StyleSheet.absoluteFill,
	row: { flexDirection: "row", alignItems: "center", gap: sizes.gap },
	text: { fontFamily: fonts.body, fontSize: sizes.text, color: colors.text },
	smallText: { fontFamily: fonts.body, fontSize: sizes.textSmall, color: colors.text },
	greenText: { color: colors.green },
	roseText: { color: colors.rosered },
	whiteText: { color: colors.text },

	button: {
		height: sizes.button,
		paddingHorizontal: sizes.padding,
		borderRadius: 15,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: sizes.gap,
	},
	primary: { backgroundColor: colors.green },
	secondary: { borderWidth: 1, borderColor: colors.green, backgroundColor: colors.background },
	clear: { borderWidth: 1, borderColor: colors.rosered, backgroundColor: colors.background },
	buttonLabel: { flexShrink: 1, fontFamily: fonts.title, fontSize: sizes.textLarge, color: colors.textOnGreen },

	tag: {
		alignSelf: "flex-start",
		backgroundColor: colors.purple,
		borderRadius: 5,
		paddingHorizontal: 12,
		paddingVertical: 6,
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
	chipLabel: { flexShrink: 1, fontFamily: fonts.title, fontSize: sizes.textSmall, color: colors.textOnWhite },

	avatarBox: { alignItems: "center", gap: 4 },
	avatar: { backgroundColor: colors.purple, borderWidth: 1, borderColor: colors.white },
	avatarSelected: { borderWidth: 2, borderColor: colors.green },
	avatarEmpty: { alignItems: "center", justifyContent: "center" },
	avatarLetter: { fontFamily: fonts.bodyBold, color: colors.white, includeFontPadding: false },
	avatarName: { fontFamily: fonts.bodyBold, fontSize: sizes.textSmall, color: colors.text },
	stackLabel: { flexShrink: 1, fontFamily: fonts.title, fontSize: sizes.textSmall, color: colors.text },

	heart: { backgroundColor: colors.green, alignItems: "center", justifyContent: "center" },
	heartSaved: { backgroundColor: colors.white },

	large: {
		height: 220,
		borderRadius: 15,
		overflow: "hidden",
		backgroundColor: colors.purple,
		justifyContent: "flex-end",
	},
	largeHeart: { position: "absolute", top: 20, right: 20 },
	largeText: { padding: 20, gap: 4 },
	largeTag: { marginBottom: 8 },
	largeTitle: { fontFamily: fonts.title, fontSize: 24, lineHeight: 34, color: colors.text },

	grid: { width: 147, gap: 10 },
	gridPhotoBox: { height: 195, borderRadius: sizes.radiusLarge, overflow: "hidden", backgroundColor: colors.purple },
	gridHeart: { position: "absolute", top: 10, right: 6 },
	gridInfo: { gap: 4 },
	gridTitle: { fontFamily: fonts.title, fontSize: 15, color: colors.green },
	price: {
		position: "absolute",
		right: 0,
		bottom: 0,
		maxWidth: "80%",
		backgroundColor: colors.purple,
		borderTopLeftRadius: sizes.radiusLarge,
		paddingHorizontal: 16,
		paddingVertical: 1,
	},
	priceText: { fontFamily: fonts.bodyBold, fontSize: sizes.textSmall, color: colors.text, includeFontPadding: false },

	modal: { flex: 1, justifyContent: "flex-end" },
	dim: { ...StyleSheet.absoluteFill, backgroundColor: colors.dim },
	panel: {
		backgroundColor: colors.background,
		borderTopLeftRadius: 15,
		borderTopRightRadius: 15,
		padding: 24,
		gap: sizes.padding,
	},
	panelTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: sizes.gap },
	panelTitle: { flexShrink: 1, fontFamily: fonts.bodyBold, fontSize: 32, color: colors.text },
	panelButtons: { flexDirection: "row", gap: sizes.gap, marginTop: 20 },

	switchRow: { flexDirection: "row", alignItems: "center", gap: sizes.padding, paddingVertical: 12 },
	track: {
		width: 86,
		height: 40,
		borderRadius: 20,
		backgroundColor: colors.background,
		boxShadow: "inset 0px 4px 4px rgba(0, 0, 0, 0.25)",
		transitionProperty: "backgroundColor",
		transitionDuration: 200,
	},
	trackOn: { backgroundColor: colors.green },
	thumb: {
		width: 40,
		height: 40,
		borderRadius: 20,
		borderWidth: 4,
		borderColor: colors.green,
		backgroundColor: colors.white,
		transform: [{ translateX: 0 }],
		transitionProperty: "transform",
		transitionDuration: 200,
	},
	thumbOn: { transform: [{ translateX: 46 }] },

	empty: { paddingHorizontal: sizes.padding, paddingTop: sizes.padding, paddingBottom: 32, gap: sizes.padding },
	emptyTitle: { fontFamily: fonts.title, fontSize: 23, color: colors.text },
	emptyAction: {
		fontFamily: fonts.title,
		fontSize: sizes.textSmall,
		color: colors.green,
		textDecorationLine: "underline",
	},
});
