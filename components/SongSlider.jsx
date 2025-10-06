import { StyleSheet, Text, View } from 'react-native'
import React, { useState, useEffect } from 'react'
import Slider from '@react-native-community/slider'
import { audioPlayerService } from '../audioPlayerServices'

const SongSlider = () => {
    const [position, setPosition] = useState(0);
    const [duration, setDuration] = useState(0);

    useEffect(() => {
        const unsubscribe = audioPlayerService.addEventListener('playbackUpdate', (data) => {
            console.log('SongSlider received update:', data);
            console.log('Setting position:', data.position, 'duration:', data.duration);
            setPosition(data.position || 0);
            setDuration(data.duration || 0);
        });

        // Get initial progress
        const initialProgress = audioPlayerService.getProgress();
        console.log('Initial progress:', initialProgress);
        setPosition(initialProgress.position);
        setDuration(initialProgress.duration);

        return unsubscribe;
    }, []);

    const handleSliderValueChange = async (value) => {
        await audioPlayerService.seekTo(value);
    };
  return (
    <View>
      <Slider
      value={position}
      minimumValue={0}
      maximumValue={duration}
      thumbTintColor='#FFFF'
      maximumTrackTintColor='#FFFF'
      style={styles.sliderContainer}
      onSlidingComplete={handleSliderValueChange}
      />
      <View style={styles.timeContainer}>
            <Text style={styles.time}>
                {duration > 0 ? new Date(position*1000).toISOString().substring(15,19) : '0:00'}
            </Text>
            <Text style={styles.time}>
                {duration > 0 ? new Date(duration*1000).toISOString().substring(15,19) : '0:00'}
            </Text>
      </View>
    </View>
  )
}

export default SongSlider

const styles = StyleSheet.create({
    sliderContainer: {
      width: 350,
      height: 40,
      marginTop: 25,
  
      flexDirection: 'row',
    },
    timeContainer: {
      width: 340,
  
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    time: {
      color: '#fff',
    },
})