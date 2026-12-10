import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
	clamp,
	Extrapolation,
	interpolate,
	useAnimatedStyle,
	useSharedValue,
	withRepeat,
	withSequence,
	withSpring,
	withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { AvatarStack, Chip, Tag } from "@/components/ui";
import { photoUrl } from "@/lib/events";
import { colors, fonts } from "@/styles/colors";

// Swipe rechts = bewaren. Links doet niks. Na de swipe veert de kaart terug en blijft ze in de feed.
// De gesture en de useAnimatedStyle-functies draaien op de UI-thread, zo volgt de kaart je vinger zonder haperen.
// onSave zit in React-state en doet een fetch, dat moet op de JS-thread: daarom scheduleOnRN.
export default function SwipeCard({ event, onSave }) {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const offset = useSharedValue(0);
	const arrowY = useSharedValue(0);
	// Na zoveel px staat de kaart op 12 graden. Verder gaat ze niet, en pas dan telt de swipe.
	const limit = width * 0.35;

	const pan = usePanGesture({
		// Pas na 12 px naar rechts is het een swipe. Eerst 12 px op of neer: de swipe faalt en de feed scrolt.
		activeOffsetX: 12,
		failOffsetY: [-12, 12],
		onUpdate: (e) => {
			"worklet";
			offset.set(clamp(e.translationX, 0, limit));
		},
		onDeactivate: (e) => {
			"worklet";
			// Losgelaten op het einde: bewaren. Hoe dan ook veert de kaart terug.
			if (!e.canceled && offset.get() >= limit) {
				scheduleOnRN(onSave);
			}
			offset.set(withSpring(0));
		},
	});

	// De dubbele pijl beweegt zacht op en neer.
	useEffect(() => {
		arrowY.set(withRepeat(withSequence(withTiming(-4, { duration: 700 }), withTiming(0, { duration: 700 })), -1));
	}, [arrowY]);

	const cardStyle = useAnimatedStyle(() => {
		"worklet";
		const rotate = interpolate(offset.get(), [0, limit], [0, 12], Extrapolation.CLAMP);
		return { transform: [{ translateX: offset.get() }, { rotate: `${rotate}deg` }] };
	});

	// De badge komt pas op de laatste 8 px.
	const saveStyle = useAnimatedStyle(() => {
		"worklet";
		const progress = interpolate(offset.get(), [limit - 8, limit], [0, 1], Extrapolation.CLAMP);
		return { opacity: progress, transform: [{ scale: 0.8 + progress * 0.2 }] };
	});

	// De hints verdwijnen zacht zodra je begint te swipen.
	const hintStyle = useAnimatedStyle(() => {
		"worklet";
		return { opacity: interpolate(Math.abs(offset.get()), [0, limit / 2], [1, 0], Extrapolation.CLAMP) };
	});

	const arrowStyle = useAnimatedStyle(() => {
		"worklet";
		return { transform: [{ translateY: arrowY.get() }] };
	});

	const saved = event.myStatus === "saved";
	const place = [event.place, event.city].filter(Boolean).join(", ");
	const friends = event.friendsGoing.slice(0, 3);

	return (
		<View style={styles.box}>
			<GestureDetector gesture={pan}>
				<Animated.View
					style={[styles.card, cardStyle]}
					accessibilityActions={[{ name: "save", label: "Bewaren" }]}
					onAccessibilityAction={onSave}
				>
					{/* De hoek linksboven blijft vrij: publiq zet daar een AI-label van 32 px. */}
					<View style={styles.photoBox}>
						<Image
							source={photoUrl(event.photo, 1080, 1920)}
							style={styles.photo}
							contentFit="cover"
							transition={300}
						/>
						{/* "concert" -> "Concert" */}
						{event.category ? <Tag label={event.category[0].toUpperCase() + event.category.slice(1)} style={styles.tag} /> : null}
						{/* Rechtsboven, want linksboven is voor het AI-label. */}
						{saved ? (
							<View style={[styles.badge, styles.saved]}>
								<Ionicons name="heart" size={18} color={colors.white} />
								<Text style={[styles.badgeText, styles.savedText]}>Bewaard</Text>
							</View>
						) : null}
						{/* Hints: links swipen = bewaren, rechts swipen = ik ga. */}
						<Animated.View style={[styles.hint, styles.hintLeft, hintStyle]}>
							<Ionicons name="chevron-back" size={20} color={colors.white} />
						</Animated.View>
						<Animated.View style={[styles.hint, styles.hintRight, hintStyle]}>
							<Ionicons name="chevron-forward" size={20} color={colors.white} />
						</Animated.View>
					</View>
					<View style={styles.info}>
						<Text style={styles.title} numberOfLines={2}>{event.title}</Text>
						<View style={styles.row}>
							<View style={styles.chips}>
								{event.dateText ? <Chip label={event.dateText} style={styles.chip} /> : null}
								{event.startTime ? <Chip label={event.startTime} style={styles.chip} /> : null}
								{place ? <Chip label={place} style={styles.chip} /> : null}
							</View>
							{friends.length > 0 ? (
								<AvatarStack
									uris={friends.map((friend) => friend.avatar)}
									names={friends.map((friend) => friend.name)}
									size={56}
								/>
							) : null}
						</View>
						<Pressable
							style={styles.arrow}
							hitSlop={12}
							accessibilityLabel="Meer info"
							onPress={() => router.push({ pathname: "/detail", params: { id: event.id } })}
						>
							<Animated.View style={arrowStyle}>
								<Ionicons name="chevron-up" size={18} color={colors.white} style={styles.arrowTop} />
								<Ionicons name="chevron-up" size={18} color={colors.white} />
							</Animated.View>
						</Pressable>
						{event.organizer ? (
							<Text style={styles.organizer} numberOfLines={1}>Door {event.organizer}</Text>
						) : null}
					</View>
				</Animated.View>
			</GestureDetector>
			{/* De badge staat rechtsboven en draait niet mee. Al bewaard: dan staat de marker er al. */}
			{saved ? null : (
				<View style={styles.badges}>
					<Animated.View style={[styles.badge, saveStyle]}>
						<Ionicons name="heart" size={20} color={colors.white} />
						<Text style={styles.badgeText}>Bewaren</Text>
					</Animated.View>
				</View>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	box: {
		width: "100%",
		maxWidth: 450,
		flex: 1,
	},
	card: {
		flex: 1,
		backgroundColor: colors.purple,
		borderRadius: 12,
		overflow: "hidden",
	},
	photoBox: {
		flex: 1,
	},
	photo: {
		flex: 1,
		backgroundColor: colors.purple,
	},
	tag: {
		position: "absolute",
		left: 24,
		bottom: 22,
	},
	hint: {
		position: "absolute",
		top: "50%",
		marginTop: -18,
		width: 36,
		height: 36,
		borderRadius: 18,
		backgroundColor: "rgba(0, 0, 0, 0.35)",
		alignItems: "center",
		justifyContent: "center",
		pointerEvents: "none",
	},
	hintLeft: {
		left: 12,
	},
	hintRight: {
		right: 12,
	},
	badges: {
		position: "absolute",
		top: 16,
		right: 16,
		alignItems: "flex-end",
		pointerEvents: "none",
	},
	badge: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		height: 46,
		paddingHorizontal: 20,
		borderRadius: 12,
		backgroundColor: colors.green,
	},
	badgeText: {
		fontFamily: fonts.title,
		fontSize: 18,
		color: colors.white,
	},
	saved: {
		position: "absolute",
		top: 16,
		right: 16,
		height: 38,
		paddingHorizontal: 14,
	},
	savedText: {
		fontSize: 16,
	},
	info: {
		paddingTop: 20,
		paddingHorizontal: 24,
		paddingBottom: 16,
		gap: 10,
	},
	title: {
		fontFamily: fonts.title,
		fontSize: 24,
		lineHeight: 40,
		color: colors.white,
		marginBottom: 12,
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 12,
	},
	chips: {
		flex: 1,
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 10,
	},
	chip: {
		maxWidth: "100%",
	},
	// De pijl ligt bovenop de rest van de kaart (zIndex, en elevation voor Android).
	arrow: {
		alignSelf: "center",
		padding: 4,
		zIndex: 5,
		elevation: 5,
	},
	arrowTop: {
		marginBottom: -11,
	},
	organizer: {
		fontFamily: fonts.bodyBold,
		fontSize: 14,
		color: colors.white,
	},
});
