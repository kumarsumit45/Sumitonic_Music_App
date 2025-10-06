import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { audioPlayerService } from '../audioPlayerServices';

const ControlCenter = () => {
    const [playBackState, setPlayBackState] = useState({ state: 'paused' });

    useEffect(() => {
        const unsubscribe = audioPlayerService.addEventListener('playbackUpdate', (data: { isPlaying: any; }) => {
            console.log('ControlCenter received playback update:', data);
            setPlayBackState({ state: data.isPlaying ? 'playing' : 'paused' });
        });

        // Get initial state
        const initialState = audioPlayerService.getPlaybackState();
        setPlayBackState(initialState);

        return unsubscribe;
    }, []);

    const skipToNext = async () => {
        await audioPlayerService.skipToNext();
    }

    const skipToPrevious = async () => {
        await audioPlayerService.skipToPrevious();
    }

    const togglePlayback = async () => {
        const currenttrack = audioPlayerService.getActiveTrack();
        console.log('Toggle playback - current state:', playBackState.state, 'track:', currenttrack?.title);

        if(currenttrack !== null){
            if(playBackState.state === 'paused' || playBackState.state === 'none'){
                console.log('Playing track...');
                const success = await audioPlayerService.play();
                console.log('Play result:', success);
                // Force immediate UI update
                setTimeout(() => audioPlayerService.forceStateUpdate(), 100);
            }else{
                console.log('Pausing track...');
                const success = await audioPlayerService.pause();
                console.log('Pause result:', success);
                // Force immediate UI update
                setTimeout(() => audioPlayerService.forceStateUpdate(), 100);
            }
        } else {
            console.log('No active track, loading first track...');
            await audioPlayerService.loadTrack(0);
            await audioPlayerService.play();
            setTimeout(() => audioPlayerService.forceStateUpdate(), 100);
        }
    }



  return (
    <View style={styles.container}>
        <Pressable
        onPress={skipToPrevious}
        >
            <MaterialIcons name="skip-previous" size={40} color='#FFFFFF' />
        </Pressable>
        <Pressable
        onPress={togglePlayback}
        >
            <MaterialIcons
            name={playBackState.state === 'playing' ? "pause" : "play-arrow"}
            size={75}
            color='#FFFFFF' />
        </Pressable>
        <Pressable
        onPress={skipToNext}
        >
            <MaterialIcons name="skip-next" size={40} color='#FFFFFF' />
        </Pressable>
      
    </View>
  )
}

const styles = StyleSheet.create({
    container: {
      marginBottom: 56,
  
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
    },
    icon: {
      color: '#FFFFFF',
    },
    playButton: {
      marginHorizontal: 24,
    },
  });

export default ControlCenter

