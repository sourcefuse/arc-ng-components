import {HttpClientTestingModule} from '@angular/common/http/testing';
import {fakeAsync, flush, TestBed, tick} from '@angular/core/testing';
import {TourStep} from '../models';
import {INTERVAL} from '../models/constants';
import {TourServiceService} from './tour-service.service';
import {TourStoreServiceService} from './tour-store-service.service';
import {filterFn, newTour} from '../mocks/tourStore.mocks';
import {of} from 'rxjs';
import {Router} from '@angular/router';
import {RouterTestingModule} from '@angular/router/testing';
describe('TourServiceService', () => {
  let service: TourStoreServiceService;
  let tourService: TourServiceService;
  let router: Router;
  const storeServiceSpy = jasmine.createSpyObj('TourStoreService', [
    'loadTour',
    'loadState',
    'getSessionId',
  ]);
  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [],
      imports: [HttpClientTestingModule, RouterTestingModule],
      providers: [
        TourServiceService,
        TourStoreServiceService,
        {provide: TourStoreServiceService, useValue: storeServiceSpy},
      ],
    });
    tourService = TestBed.inject(TourServiceService);
  });
  it('should have default max wait time as 3000', () => {
    const maxTime = 3000;
    const result = tourService.maxWaitTime;
    expect(result).toEqual(maxTime);
  });
  it('should have default exitOnEsc as true', () => {
    const result = tourService.exitOnEsc;
    expect(result).toEqual(true);
  });

  it('passes scroll options to Shepherd without scrolling the first step twice', fakeAsync(() => {
    const element = document.createElement('div');
    const scroll = spyOn(element, 'scrollIntoView');
    const options: ScrollIntoViewOptions = {behavior: 'auto', block: 'end'};
    const step: TourStep = {
      ...newTour.tourSteps[0],
      buttons: [],
      attachTo: {element, on: 'bottom', type: 'element', scrollTo: options},
    };
    const next = {
      ...step,
      id: '2',
      attachTo: {...step.attachTo, scrollTo: false},
    };
    const last = {
      ...step,
      id: '3',
      attachTo: {...step.attachTo, scrollTo: true},
    };
    storeServiceSpy.getSessionId.and.returnValue('1');
    storeServiceSpy.loadTour.and.returnValue(
      of({...newTour, tourSteps: [step, next, last]}),
    );
    storeServiceSpy.loadState.and.returnValue(of({step: step.id}));
    tourService.run('1');
    const tour = tourService.getTour();
    spyOn(tour, 'start');
    tick(INTERVAL);
    expect(tour.start).toHaveBeenCalled();
    expect(tour.getById(step.id)?.options.scrollTo).toEqual(options);
    expect(tour.getById(next.id)?.options.scrollTo).toBe(false);
    expect(tour.getById(last.id)?.options.scrollTo).toEqual({
      behavior: 'smooth',
      block: 'center',
    });
    expect(scroll).not.toHaveBeenCalled();
  }));

  it('should run the tour ', fakeAsync(() => {
    const sessionId = '1';
    storeServiceSpy.loadTour.and.callFake(() => of(newTour));
    storeServiceSpy.getSessionId.and.callFake(() => sessionId);
    const triggerTourSpy = spyOn<any>(tourService, 'triggerTour'); //NOSONAR
    triggerTourSpy.and.callFake(() => {});
    tourService.run('1', {key: 'Skip'}, {}, filterFn, {});
    flush();
    expect(triggerTourSpy).toHaveBeenCalledOnceWith(newTour, {});
    expect(storeServiceSpy.loadTour).toHaveBeenCalledWith({
      tourId: '1',
      sessionId,
    });
  }));
});
