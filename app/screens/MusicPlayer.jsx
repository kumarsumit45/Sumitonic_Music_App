import ControlCenter from '@/components/ControlCenter'
import SongInfo from '@/components/SongInfo'
import SongSlider from '@/components/SongSlider'
import React, { useEffect, useRef, useState } from 'react'
import { Dimensions, FlatList, Image, StyleSheet, Text, View } from 'react-native'
import { audioPlayerService } from '../../audioPlayerServices'
import { playerListData } from '../constants'


const {width} = Dimensions.get("window")


const MusicPlayer = () => {
    const [track, setTrack] = useState();
    const [activeTrackIndex, setActiveTrackIndex] = useState(0);
    const flatListRef = useRef(null);

    useEffect(() => {
        // Initialize the player with the first track
        const initializePlayer = async () => {
            await audioPlayerService.setupPlayer();
            await audioPlayerService.loadTrack(0);
            setTrack(audioPlayerService.getActiveTrack());
            setActiveTrackIndex(0);
        };

        initializePlayer();

        // Listen for track changes
        const unsubscribe = audioPlayerService.addEventListener('trackChanged', (data) => {
            setTrack(data.track);
            setActiveTrackIndex(data.index);

            // Scroll to the active track
            if (flatListRef.current) {
                flatListRef.current.scrollToIndex({
                    index: data.index,
                    animated: true,
                });
            }
        });

        return () => {
            unsubscribe();
            audioPlayerService.cleanup();
        };
    }, []);

    const renderArtWork = ({ item, index }) => {
        const isActiveTrack = index === activeTrackIndex;
        return(
            <View style={styles.listArtWrapper}>
                <View style={styles.albumContainer}>
                    {item?.artwork && (
                        <Image
                        style={[
                            styles.albumArtImg,
                            { opacity: isActiveTrack ? 1 : 0.3 }
                        ]}
                        source={{uri: item.artwork.toString()}}
                        />
                    )}
                </View>
            </View>
        )
    }

  return (
    <View style={styles.container}>
      <Text style={styles.appTitle}>SUMItonic Music Player</Text>
      <FlatList
      ref={flatListRef}
      horizontal
      data={playerListData}
      renderItem={renderArtWork}
      keyExtractor={song => song.id.toString()}
      showsHorizontalScrollIndicator={false}
      pagingEnabled
      initialScrollIndex={0}
      getItemLayout={(data, index) => (
        { length: width, offset: width * index, index }
      )}
      style={styles.albumList}
      />
      <SongInfo track={track} />
      <SongSlider />
      <ControlCenter />
    </View>
  )
}



const styles = StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#001d23',
    },
    appTitle: {
      fontSize: 28,
      fontWeight: 'bold',
      color: '#FFFFFF',
      textAlign: 'center',
      marginTop: 20,
      marginBottom: 10,
    },
    albumList: {
      marginBottom: 10,
    },
    listArtWrapper: {
      width: width,
      justifyContent: 'center',
      alignItems: 'center',
    },
    albumContainer: {
      width: 300,
      height: 300,
    },
    albumArtImg: {
      height: '100%',
      borderRadius: 4,
    },
})

export default MusicPlayer