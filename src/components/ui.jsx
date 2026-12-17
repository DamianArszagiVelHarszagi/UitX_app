// Toggle: <Toggle value={aan} onChange={setAan} label="Meldingen" />
// Slider: <Slider value={prijs} min={0} max={100} step={5} onChange={setPrijs} />
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import {
	KeyboardAvoidingView,
	Modal,
	Pressable,
	StyleSheet,
	Text,
	View,
	useWindowDimensions,
} from "react-native";
import {
	GestureDetector,
	GestureHandlerRootView,
	useCompetingGestures,
	usePanGesture,
	useTapGesture,
} from "react-native-gesture-handler";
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

function usePressScale(pressedScale) {
	const scale = useSharedValue(1);
	const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
	return {
		style,
		onPressIn: () => scale.set(withTiming(pressedScale, { duration: 100 })),
		onPressOut: () => scale.set(withTiming(1, { duration: 150 })),
	};
}

export function Button({ label, onPress, variant = "primary", icon, style }) {
	const press = usePressScale(0.96);
	// secondary = wit zoals clear, groene rand is "geselecteerd" in de stijlgids
	const look = variant === "secondary" ? "clear" : variant;
	return (
		<AnimatedPressable
			onPress={onPress}
			onPressIn={press.onPressIn}
			onPressOut={press.onPressOut}
			accessibilityRole="button"
			hitSlop={8}
			style={[styles.button, styles[look], style, press.style]}
		>
			{icon}
			<Text
				numberOfLines={1}
				style={[
					styles.buttonLabel,
					look === "outline" && styles.greenText,
					look === "clear" && styles.whiteText,
				]}
			>
				{label}
			</Text>
		</AnimatedPressable>
	);
}

export function Tag({ label, style }) {
	return (
		<View style={[styles.tag, style]}>
			<Text style={styles.tagLabel} numberOfLines={1}>{label}</Text>
		</View>
	);
}

export function Chip({ label, style }) {
	return (
		<View style={[styles.chip, style]}>
			<Text style={styles.chipLabel} numberOfLines={1}>{label}</Text>
		</View>
	);
}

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

export function AvatarStack({ uris, names, label, size = 28, style }) {
	return (
		<View style={[styles.row, style]}>
			<View style={styles.stack}>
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

export function Heart({ saved, onPress, size = 42, style }) {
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
				<Image
					source={saved ? require("@/assets/icons/heart_white.svg") : require("@/assets/icons/heart_green.svg")}
					style={{ width: size * 0.45, height: size * 0.39 }}
					contentFit="contain"
				/>
			</Animated.View>
		</AnimatedPressable>
	);
}

// stijlgids: paars 72% naar transparant over foto's
const photoGradient = ["rgba(52, 12, 127, 0)", "rgba(52, 12, 127, 0.72)"];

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
					<LinearGradient colors={photoGradient} locations={[0.5, 1]} style={styles.fill} />
					<Heart saved={saved} onPress={onSave} size={28} style={styles.gridHeart} />
					{price ? (
						<View style={styles.price}>
							<Text style={styles.priceText} numberOfLines={1}>{price}</Text>
						</View>
					) : null}
				</View>
				<View>
					<Text style={styles.gridTitle} numberOfLines={2}>{title}</Text>
					{date ? <Text style={styles.meta} numberOfLines={1}>{date}</Text> : null}
				</View>
			</Pressable>
		);
	}

	const dateAndPlace = [date, place].filter(Boolean).join(", ");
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
			<LinearGradient colors={photoGradient} locations={[0.35, 1]} style={styles.fill} />
			<View style={styles.largeTop}>
				{/* lege view zodat het hart rechts blijft */}
				{tag ? <Tag label={tag} /> : <View />}
				<Heart saved={saved} onPress={onSave} />
			</View>
			<View style={styles.largeText}>
				<Text style={styles.largeTitle} numberOfLines={2}>{title}</Text>
				{dateAndPlace ? <Text style={styles.meta} numberOfLines={1}>{dateAndPlace}</Text> : null}
			</View>
		</Pressable>
	);
}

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
			{/* modal heeft op android een eigen root nodig, anders werkt de slider niet */}
			<GestureHandlerRootView style={styles.modal}>
				<Animated.View style={[styles.dim, dimStyle]}>
					<Pressable style={styles.flex} onPress={onClose} accessible={false} />
				</Animated.View>
				<KeyboardAvoidingView behavior="padding">
					<Animated.View style={[styles.panel, { paddingBottom: Math.max(insets.bottom, 24) }, panelStyle]}>
						<View style={styles.panelTop}>
							<Text style={styles.panelTitle} numberOfLines={1} accessibilityRole="header" accessibilityLiveRegion="polite">
								{shown.title}
							</Text>
							<Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Sluiten">
								<Image source={require("@/assets/icons/close_green.svg")} style={styles.closeIcon} contentFit="contain" />
							</Pressable>
						</View>
						{shown.children}
						{applyLabel ? (
							<View style={styles.panelButtons}>
								{clearLabel ? <Button label={clearLabel} variant="clear" onPress={onClear} style={styles.flex} /> : null}
								<Button label={applyLabel} onPress={onApply} style={styles.flex} />
							</View>
						) : null}
					</Animated.View>
				</KeyboardAvoidingView>
			</GestureHandlerRootView>
		</Modal>
	);
}

export function EmptyState({ title, text, actionLabel, onAction }) {
	return (
		<Animated.View entering={FadeIn.duration(300)} style={styles.empty}>
			<Text style={styles.emptyTitle}>{title}</Text>
			{text ? <Text style={styles.text}>{text}</Text> : null}
			{actionLabel ? (
				<Pressable onPress={onAction} hitSlop={12} accessibilityRole="button">
					<Text style={styles.emptyAction}>{actionLabel}</Text>
				</Pressable>
			) : null}
		</Animated.View>
	);
}

export function Toggle({ value, onChange, label }) {
	return (
		<Pressable
			onPress={() => onChange(!value)}
			hitSlop={8}
			accessibilityRole="switch"
			accessibilityLabel={label}
			accessibilityState={{ checked: value }}
			style={[styles.toggle, value && styles.toggleOn]}
		>
			<View style={styles.thumb} />
		</Pressable>
	);
}

export function Slider({ value, min, max, step = 1, onChange, label }) {
	const [width, setWidth] = useState(0);
	// 40 is het bolletje, 20 de helft ervan
	const room = Math.max(width - 40, 1);
	// clampen, anders staat het bolletje naast de baan bij een oude waarde
	const ratio = max > min ? Math.min(Math.max((value - min) / (max - min), 0), 1) : 0;
	const left = ratio * room;

	function moveTo(x) {
		const touchRatio = Math.min(Math.max((x - 20) / room, 0), 1);
		const next = Math.min(max, min + Math.round((touchRatio * (max - min)) / step) * step);
		if (next !== value) onChange(next);
	}

	const pan = usePanGesture({
		runOnJS: true,
		activeOffsetX: [-8, 8],
		failOffsetY: [-10, 10],
		onUpdate: (event) => moveTo(event.x),
	});
	const tap = useTapGesture({
		runOnJS: true,
		maxDistance: 10,
		onActivate: (event) => moveTo(event.x),
	});
	// wie eerst actief wordt wint: stil tikken = tap, slepen = pan
	const gesture = useCompetingGestures(pan, tap);

	return (
		<GestureDetector gesture={gesture}>
			<View
				onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
				accessible
				accessibilityLabel={label}
				accessibilityRole="adjustable"
				accessibilityValue={{ min, max, now: value }}
				accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
				onAccessibilityAction={(event) => {
					const change = event.nativeEvent.actionName === "increment" ? step : -step;
					const next = Math.min(Math.max(value + change, min), max);
					if (next !== value) onChange(next);
				}}
				style={styles.slider}
			>
				<View style={styles.sliderTrack}>
					<View style={[styles.sliderFill, { width: left + 20 }]} />
				</View>
				<View style={[styles.thumb, styles.sliderThumb, { left }]} />
			</View>
		</GestureDetector>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	fill: StyleSheet.absoluteFill,
	row: { flexDirection: "row", alignItems: "center", gap: sizes.gap },
	text: { fontFamily: fonts.body, fontSize: sizes.text, color: colors.text },
	greenText: { color: colors.green },
	whiteText: { color: colors.white },

	button: {
		minHeight: sizes.button,
		paddingHorizontal: 24,
		paddingVertical: 8,
		borderRadius: 15,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: sizes.gap,
	},
	primary: { backgroundColor: colors.green },
	outline: { borderWidth: 1, borderColor: colors.green, backgroundColor: colors.background },
	clear: { borderWidth: 1, borderColor: colors.white, backgroundColor: colors.background },
	buttonLabel: { flexShrink: 1, fontFamily: fonts.title, fontSize: sizes.textLarge, color: colors.textOnGreen },

	tag: {
		alignSelf: "flex-start",
		backgroundColor: colors.purple,
		borderRadius: 5,
		paddingHorizontal: 16,
		paddingVertical: 4,
	},
	tagLabel: { fontFamily: fonts.title, fontSize: sizes.textSmall, color: colors.text },

	chip: {
		alignSelf: "flex-start",
		backgroundColor: colors.white,
		borderRadius: 5,
		paddingHorizontal: 16,
		paddingVertical: 8,
	},
	chipLabel: { fontFamily: fonts.titleRegular, fontSize: sizes.textSmall, color: colors.purple },

	avatarBox: { alignItems: "center" },
	avatar: { backgroundColor: colors.purple, borderWidth: 1, borderColor: colors.white },
	avatarSelected: { borderWidth: 2, borderColor: colors.green },
	avatarEmpty: { alignItems: "center", justifyContent: "center" },
	avatarLetter: { fontFamily: fonts.bodyBold, color: colors.white, includeFontPadding: false },
	avatarName: { fontFamily: fonts.body, fontSize: sizes.textSmall, color: colors.text },
	stack: { flexDirection: "row", alignItems: "center" },
	stackLabel: { flexShrink: 1, fontFamily: fonts.body, fontSize: sizes.textSmall, color: colors.white },

	heart: {
		backgroundColor: colors.background,
		borderWidth: 1,
		borderColor: colors.green,
		alignItems: "center",
		justifyContent: "center",
	},
	heartSaved: { backgroundColor: colors.green },

	large: {
		height: 220,
		borderRadius: 15,
		overflow: "hidden",
		backgroundColor: colors.purple,
		justifyContent: "flex-end",
	},
	largeTop: {
		position: "absolute",
		top: 16,
		left: 16,
		right: 16,
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "flex-start",
	},
	largeText: { padding: 16, gap: 8 },
	largeTitle: { fontFamily: fonts.title, fontSize: 24, lineHeight: 34, color: colors.text },
	meta: { fontFamily: fonts.titleRegular, fontSize: sizes.textSmall, color: colors.text },

	grid: { width: 147, gap: 8 },
	gridPhotoBox: { height: 195, borderRadius: sizes.radiusLarge, overflow: "hidden", backgroundColor: colors.purple },
	gridHeart: { position: "absolute", top: 8, right: 8 },
	gridTitle: { fontFamily: fonts.title, fontSize: 14, color: colors.green },
	price: {
		position: "absolute",
		right: 0,
		bottom: 0,
		maxWidth: "80%",
		backgroundColor: colors.purple,
		borderTopLeftRadius: sizes.radiusLarge,
		paddingHorizontal: 16,
		paddingVertical: 4,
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
	panelTitle: { flexShrink: 1, fontFamily: fonts.title, fontSize: 24, color: colors.white },
	closeIcon: { width: 22, height: 22 },
	panelButtons: { flexDirection: "row", gap: sizes.gap, marginTop: 16 },

	empty: { paddingHorizontal: sizes.padding, paddingTop: sizes.padding, paddingBottom: 32, gap: sizes.padding },
	emptyTitle: { fontFamily: fonts.title, fontSize: 20, color: colors.text },
	emptyAction: {
		fontFamily: fonts.title,
		fontSize: sizes.textSmall,
		color: colors.green,
		textDecorationLine: "underline",
	},

	toggle: {
		width: 86,
		height: 40,
		borderRadius: 20,
		backgroundColor: colors.background,
		boxShadow: "inset 0 4px 4px rgba(0, 0, 0, 0.25)",
		alignItems: "flex-start",
	},
	toggleOn: { backgroundColor: colors.green, alignItems: "flex-end" },
	thumb: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: colors.white,
		borderWidth: 4,
		borderColor: colors.green,
	},

	slider: { height: 40, justifyContent: "center" },
	sliderTrack: {
		height: 23,
		borderRadius: 11.5,
		backgroundColor: colors.background,
		boxShadow: "inset 0 4px 4px rgba(0, 0, 0, 0.25)",
		overflow: "hidden",
	},
	sliderFill: { height: 23, borderRadius: 11.5, backgroundColor: colors.green },
	sliderThumb: { position: "absolute", top: 0 },
});
